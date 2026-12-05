import { prisma } from '../config/database.js';

export class LeaderboardService {
  async getGlobal(currentUserId: string, limit = 100) {
    // Aggregate: sum of scores from completed tests per user
    const results = await prisma.test.groupBy({
      by: ['userId'],
      where: { status: 'COMPLETED' },
      _sum: { score: true },
      _count: { id: true },
      _avg: { score: true },
      orderBy: { _sum: { score: 'desc' } },
      take: limit,
    });

    const userIds = results.map((r) => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, college: true, profilePictureUrl: true },
    });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const entries = results.map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      name: userMap[r.userId]?.name || 'Unknown',
      college: userMap[r.userId]?.college || '',
      profilePicture: userMap[r.userId]?.profilePictureUrl || null,
      score: Math.round(Number(r._sum.score || 0)),
      testsCompleted: r._count.id,
      accuracy: Math.round(Number(r._avg.score || 0)),
    }));

    // Find current user's rank
    const userRank = entries.find((e) => e.userId === currentUserId) || null;
    const userRankIndex = entries.findIndex((e) => e.userId === currentUserId);

    // If user not in top N, fetch their stats separately
    let myEntry = userRank;
    if (!myEntry) {
      const myStats = await prisma.test.aggregate({
        where: { userId: currentUserId, status: 'COMPLETED' },
        _sum: { score: true },
        _count: { id: true },
        _avg: { score: true },
      });
      const me = await prisma.user.findUnique({
        where: { id: currentUserId },
        select: { name: true, college: true, profilePictureUrl: true },
      });

      // Count how many users have higher score
      const higherCount = await prisma.test.groupBy({
        by: ['userId'],
        where: { status: 'COMPLETED' },
        _sum: { score: true },
        having: { score: { _sum: { gt: Number(myStats._sum.score || 0) } } },
      });

      myEntry = {
        rank: higherCount.length + 1,
        userId: currentUserId,
        name: me?.name || 'You',
        college: me?.college || '',
        profilePicture: me?.profilePictureUrl || null,
        score: Math.round(Number(myStats._sum.score || 0)),
        testsCompleted: myStats._count.id,
        accuracy: Math.round(Number(myStats._avg.score || 0)),
      };
    }

    return { entries, myEntry, totalParticipants: entries.length };
  }

  async getByCollege(currentUserId: string) {
    const me = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: { college: true },
    });

    if (!me?.college) {
      return { entries: [], myEntry: null, totalParticipants: 0 };
    }

    const collegeUsers = await prisma.user.findMany({
      where: { college: me.college },
      select: { id: true },
    });
    const collegeUserIds = collegeUsers.map((u) => u.id);

    const results = await prisma.test.groupBy({
      by: ['userId'],
      where: { status: 'COMPLETED', userId: { in: collegeUserIds } },
      _sum: { score: true },
      _count: { id: true },
      _avg: { score: true },
      orderBy: { _sum: { score: 'desc' } },
    });

    const userIds = results.map((r) => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, college: true, profilePictureUrl: true },
    });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const entries = results.map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      name: userMap[r.userId]?.name || 'Unknown',
      college: userMap[r.userId]?.college || '',
      profilePicture: userMap[r.userId]?.profilePictureUrl || null,
      score: Math.round(Number(r._sum.score || 0)),
      testsCompleted: r._count.id,
      accuracy: Math.round(Number(r._avg.score || 0)),
    }));

    const myEntry = entries.find((e) => e.userId === currentUserId) || null;
    return { entries, myEntry, totalParticipants: entries.length };
  }

  async getBySubject(subjectId: string, currentUserId: string) {
    const results = await prisma.test.groupBy({
      by: ['userId'],
      where: { status: 'COMPLETED', subjectId },
      _sum: { score: true },
      _count: { id: true },
      _avg: { score: true },
      orderBy: { _sum: { score: 'desc' } },
      take: 100,
    });

    const userIds = results.map((r) => r.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, college: true, profilePictureUrl: true },
    });
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const entries = results.map((r, index) => ({
      rank: index + 1,
      userId: r.userId,
      name: userMap[r.userId]?.name || 'Unknown',
      college: userMap[r.userId]?.college || '',
      profilePicture: userMap[r.userId]?.profilePictureUrl || null,
      score: Math.round(Number(r._sum.score || 0)),
      testsCompleted: r._count.id,
      accuracy: Math.round(Number(r._avg.score || 0)),
    }));

    const myEntry = entries.find((e) => e.userId === currentUserId) || null;
    return { entries, myEntry, totalParticipants: entries.length };
  }
}

export const leaderboardService = new LeaderboardService();
