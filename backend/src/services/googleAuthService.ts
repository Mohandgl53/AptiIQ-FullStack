import { OAuth2Client } from "google-auth-library";
import { prisma } from "../config/database.js";
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } from "../utils/jwt.js";
import { AuthenticationError } from "../utils/errors.js";
import { logger } from "../config/logger.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export async function googleAuth(idToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new AuthenticationError("Google OAuth not configured");

  // Verify the ID token
  let payload: { sub: string; email: string; name: string; picture?: string } | undefined;
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: clientId });
    const p = ticket.getPayload();
    if (!p || !p.email) throw new Error("Invalid token payload");
    payload = { sub: p.sub, email: p.email, name: p.name || p.email, picture: p.picture };
  } catch {
    throw new AuthenticationError("Invalid Google token");
  }

  // Upsert user
  let user = await prisma.user.findUnique({ where: { email: payload.email }, include: { userBadges: { include: { badge: true } } } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: payload.email,
        name: payload.name,
        passwordHash: "GOOGLE_OAUTH_NO_PASSWORD",
        role: "STUDENT",
        profilePictureUrl: payload.picture || null,
      },
      include: { userBadges: { include: { badge: true } } },
    });
    logger.info("New user via Google OAuth", { userId: user.id, email: user.email });
  } else {
    // Update profile picture if changed
    if (payload.picture && user.profilePictureUrl !== payload.picture) {
      await prisma.user.update({ where: { id: user.id }, data: { profilePictureUrl: payload.picture } });
    }
  }

  const accessToken = generateAccessToken({ userId: user.id, email: user.email, role: user.role });
  const refreshToken = generateRefreshToken();
  await prisma.refreshToken.create({ data: { token: refreshToken, userId: user.id, expiresAt: getRefreshTokenExpiry() } });

  const badges = user.userBadges.map((ub) => ({
    id: ub.badge.id, name: ub.badge.name, description: ub.badge.description || "",
    icon: ub.badge.icon || "🏆", earnedAt: ub.earnedAt.toISOString(),
  }));

  return {
    user: {
      id: user.id, email: user.email, name: user.name, role: user.role,
      college: user.college, profilePictureUrl: user.profilePictureUrl,
      linkedinUrl: user.linkedinUrl, timezone: user.timezone,
      currentStreak: user.currentStreak, longestStreak: user.longestStreak,
      createdAt: user.createdAt.toISOString(), badges,
    },
    accessToken,
    refreshToken,
  };
}