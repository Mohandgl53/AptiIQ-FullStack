import { prisma } from '../config/database.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';
import { socketService } from './socketService.js';

export class TournamentService {
  async getAll(organizerType?: string, status?: string) {
    const where: any = {};
    if (organizerType && organizerType !== 'all') {
      where.organizerType = organizerType.toUpperCase();
    }
    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    const tournaments = await prisma.tournament.findMany({
      where,
      include: {
        _count: { select: { participants: true } },
        participants: { select: { userId: true } },
      },
      orderBy: { startDate: 'asc' },
    });

    return tournaments;
  }

  async getById(id: string) {
    const t = await prisma.tournament.findUnique({
      where: { id },
      include: {
        _count: { select: { participants: true } },
        participants: {
          include: { user: { select: { id: true, name: true, college: true } } },
          orderBy: { rank: 'asc' },
        },
      },
    });
    if (!t) throw new NotFoundError('Tournament');
    return t;
  }

  async register(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) throw new NotFoundError('Tournament');

    if (tournament.status === 'COMPLETED') {
      throw new ValidationError('Tournament is already completed');
    }

    const existing = await prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });
    if (existing) throw new ValidationError('Already registered for this tournament');

    if (tournament.maxParticipants) {
      const count = await prisma.tournamentParticipant.count({ where: { tournamentId } });
      if (count >= tournament.maxParticipants) {
        throw new ValidationError('Tournament is full');
      }
    }

    const participant = await prisma.tournamentParticipant.create({
      data: { tournamentId, userId },
    });

    // Emit tournament update (new registration)
    const updatedCount = await prisma.tournamentParticipant.count({ where: { tournamentId } });
    socketService.emitTournamentUpdate(tournamentId, {
      type: 'registration',
      participantCount: updatedCount,
    });

    return participant;
  }

  async getMyTournaments(userId: string) {
    return prisma.tournamentParticipant.findMany({
      where: { userId },
      include: {
        tournament: true,
      },
      orderBy: { registeredAt: 'desc' },
    });
  }

  async getLeaderboard(tournamentId: string) {
    const participants = await prisma.tournamentParticipant.findMany({
      where: { tournamentId, score: { not: null } },
      include: { user: { select: { id: true, name: true, college: true, profilePictureUrl: true } } },
      orderBy: [{ score: 'desc' }, { completedAt: 'asc' }],
    });
    const leaderboard = participants.map((p, i) => ({
      rank: i + 1,
      userId: p.userId,
      name: p.user.name,
      college: p.user.college,
      profilePicture: p.user.profilePictureUrl,
      score: Number(p.score),
      completedAt: p.completedAt,
    }));

    // Emit leaderboard update to all clients watching this tournament
    socketService.emitLeaderboardUpdate(tournamentId, leaderboard);

    return leaderboard;
  }

  // Admin: create tournament
  async create(data: {
    name: string;
    description: string;
    organizer: string;
    organizerType: string;
    level: string;
    startDate: string;
    endDate: string;
    registrationDeadline: string;
    prizePool: string;
    maxParticipants?: number;
    duration: number;
    questionsCount: number;
    tags?: string[];
  }) {
    return prisma.tournament.create({
      data: {
        name: data.name,
        description: data.description,
        organizer: data.organizer,
        organizerType: data.organizerType.toUpperCase() as any,
        level: data.level.toUpperCase() as any,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        registrationDeadline: new Date(data.registrationDeadline),
        prizePool: data.prizePool,
        maxParticipants: data.maxParticipants,
        duration: data.duration,
        questionsCount: data.questionsCount,
        tags: data.tags || [],
      },
    });
  }
}

export const tournamentService = new TournamentService();
