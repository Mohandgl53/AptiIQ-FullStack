import { Request, Response } from 'express';
import { tournamentService } from '../services/tournamentService.js';
import { successResponse, errorResponse } from '../utils/response.js';
import { logger } from '../config/logger.js';

export class TournamentController {
  async getAll(req: Request, res: Response) {
    try {
      const { organizerType, status } = req.query as Record<string, string>;
      const tournaments = await tournamentService.getAll(organizerType, status);
      const userId = (req as any).user?.userId;

      const result = tournaments.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        organizer: t.organizer,
        organizerType: t.organizerType.toLowerCase(),
        level: t.level.toLowerCase(),
        status: t.status.toLowerCase(),
        startDate: t.startDate.toISOString(),
        endDate: t.endDate.toISOString(),
        registrationDeadline: t.registrationDeadline.toISOString(),
        prizePool: t.prizePool,
        maxParticipants: t.maxParticipants,
        duration: t.duration,
        questionsCount: t.questionsCount,
        tags: t.tags,
        participants: t._count.participants,
        isRegistered: userId ? t.participants.some((p: any) => p.userId === userId) : false,
      }));

      res.json(successResponse(result));
    } catch (err) {
      logger.error('getAll tournaments error', err);
      res.status(500).json(errorResponse('Failed to fetch tournaments'));
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const t = await tournamentService.getById(String(req.params.id));
      const userId = (req as any).user?.userId;
      res.json(successResponse({
        ...t,
        organizerType: t.organizerType.toLowerCase(),
        level: t.level.toLowerCase(),
        status: t.status.toLowerCase(),
        participants: t._count.participants,
        isRegistered: userId ? t.participants.some((p: any) => p.userId === userId) : false,
      }));
    } catch (err: any) {
      res.status(err.statusCode || 404).json(errorResponse(err.message || 'Not found'));
    }
  }

  async register(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      await tournamentService.register(String(req.params.id), userId);
      res.json(successResponse({ message: 'Registered successfully' }));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Registration failed'));
    }
  }

  async getMyTournaments(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const data = await tournamentService.getMyTournaments(userId);
      res.json(successResponse(data));
    } catch (err) {
      res.status(500).json(errorResponse('Failed to fetch your tournaments'));
    }
  }

  async getLeaderboard(req: Request, res: Response) {
    try {
      const data = await tournamentService.getLeaderboard(String(req.params.id));
      res.json(successResponse(data));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Failed to fetch leaderboard'));
    }
  }

  async create(req: Request, res: Response) {
    try {
      const tournament = await tournamentService.create(req.body);
      res.status(201).json(successResponse(tournament));
    } catch (err: any) {
      res.status(err.statusCode || 400).json(errorResponse(err.message || 'Failed to create tournament'));
    }
  }
}

export const tournamentController = new TournamentController();
