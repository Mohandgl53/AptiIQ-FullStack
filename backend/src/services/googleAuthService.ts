import { OAuth2Client } from "google-auth-library";
import { prisma } from "../config/database.js";
import { generateAccessToken, generateRefreshToken, getRefreshTokenExpiry } from "../utils/jwt.js";
import { AuthenticationError, GoogleAccountNotFoundError, ValidationError } from "../utils/errors.js";
import { logger } from "../config/logger.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

/**
 * Google authentication with an explicit intent:
 * - `login`: only succeeds for an existing account. A Google account with no
 *   AptiIQ account raises GoogleAccountNotFoundError — never creates one.
 * - `register`: creates the account with the explicitly selected role
 *   (student/teacher). A role is mandatory; an existing account simply logs in.
 */
export async function googleAuth(idToken: string, requestedRole?: string, intent: "login" | "register" = "login") {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new AuthenticationError("Google OAuth not configured");

  // Role for a brand-new account. Only valid when explicitly selected.
  const normalizedRole = requestedRole?.toLowerCase();
  const newAccountRole =
    normalizedRole === "teacher" ? "TEACHER" : normalizedRole === "student" ? "STUDENT" : null;

  // Sign-up with Google is never allowed without an explicit Student/Teacher choice.
  if (intent === "register" && !newAccountRole) {
    throw new ValidationError("Please select Student or Teacher before signing up with Google");
  }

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

  // Find the account by verified Google email
  let user = await prisma.user.findUnique({ where: { email: payload.email }, include: { userBadges: { include: { badge: true } } } });

  if (!user) {
    if (intent !== "register") {
      logger.info("Google sign-in with no existing account — directing to account creation", { email: payload.email });
      throw new GoogleAccountNotFoundError();
    }
    if (!newAccountRole) {
      throw new ValidationError("Please select Student or Teacher before signing up with Google");
    }
    user = await prisma.user.create({
      data: {
        email: payload.email,
        name: payload.name,
        passwordHash: "GOOGLE_OAUTH_NO_PASSWORD",
        role: newAccountRole,
        profilePictureUrl: payload.picture || null,
      },
      include: { userBadges: { include: { badge: true } } },
    });
    logger.info("New user via Google OAuth", { userId: user.id, email: user.email, role: newAccountRole });
  } else {
    // Keep uploaded avatars, but refresh a Google-hosted avatar when Google
    // returns a new URL. This prevents sign-in from replacing a user's upload.
    const currentPictureIsGoogleHosted = user.profilePictureUrl
      ? new URL(user.profilePictureUrl, 'https://aptiiq.local').hostname.endsWith('googleusercontent.com')
      : false;
    if (payload.picture && (!user.profilePictureUrl || currentPictureIsGoogleHosted) && user.profilePictureUrl !== payload.picture) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { profilePictureUrl: payload.picture },
        include: { userBadges: { include: { badge: true } } },
      });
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
