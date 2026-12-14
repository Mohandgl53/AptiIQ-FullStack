import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../../features/auth/store/authStore';
import { getValidAccessToken } from '../../features/auth/session';
import { SOCKET_BASE_URL } from '../constants';
import type {
  LeaderboardEntry,
  NotificationItem,
  TestGradedEvent,
  TestSubmissionEvent,
  TournamentUpdateEvent,
} from '../types';

export const useSocket = () => {
  const { user } = useAuthStore();
  const userId = user?.id;
  const [connectedSocket, setConnectedSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!userId) return;

    let disposed = false;
    let socket: Socket | null = null;

    const connect = async () => {
      const token = await getValidAccessToken();
      if (disposed || !token) return;

      socket = io(SOCKET_BASE_URL, {
        transports: ['websocket', 'polling'],
        auth: (callback) => callback({ token }),
        autoConnect: false,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 5,
      });

      socket.on('connect', () => {
        if (socket) setConnectedSocket(socket);
      });

      socket.on('disconnect', () => {
        setConnectedSocket(null);
      });

      socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error.message);
      });

      socket.connect();
    };

    void connect();

    // Cleanup on unmount
    return () => {
      disposed = true;
      socket?.disconnect();
      setConnectedSocket(null);
    };
  }, [userId]);

  return user ? connectedSocket : null;
};

/**
 * Hook to listen for new notifications
 */
export const useNotificationSocket = (onNotification: (notification: NotificationItem) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('notification:new', onNotification);

    return () => {
      socket.off('notification:new', onNotification);
    };
  }, [socket, onNotification]);
};

/**
 * Hook to listen for notification count updates
 */
export const useNotificationCountSocket = (onCountUpdate: (data: { unreadCount: number }) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('notification:count', onCountUpdate);

    return () => {
      socket.off('notification:count', onCountUpdate);
    };
  }, [socket, onCountUpdate]);
};

/**
 * Hook to listen for leaderboard updates (tournament-specific)
 */
export const useLeaderboardSocket = (tournamentId: string | null, onUpdate: (leaderboard: LeaderboardEntry[]) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !tournamentId) return;

    // Join tournament room
    socket.emit('join', `tournament:${tournamentId}`);

    socket.on('leaderboard:update', onUpdate);

    return () => {
      socket.off('leaderboard:update', onUpdate);
    };
  }, [socket, tournamentId, onUpdate]);
};

/**
 * Hook to listen for global leaderboard updates
 */
export const useGlobalLeaderboardSocket = (onUpdate: (leaderboard: LeaderboardEntry[]) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    // Join global leaderboard room
    socket.emit('join', 'leaderboard:global');

    socket.on('leaderboard:global', onUpdate);

    return () => {
      socket.off('leaderboard:global', onUpdate);
    };
  }, [socket, onUpdate]);
};

/**
 * Hook to listen for test submissions (teacher)
 */
export const useTestSubmissionSocket = (onSubmission: (submission: TestSubmissionEvent) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('test:submission', onSubmission);

    return () => {
      socket.off('test:submission', onSubmission);
    };
  }, [socket, onSubmission]);
};

/**
 * Hook to listen for test graded notifications (student)
 */
export const useTestGradedSocket = (onGraded: (result: TestGradedEvent) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('test:graded', onGraded);

    return () => {
      socket.off('test:graded', onGraded);
    };
  }, [socket, onGraded]);
};

/**
 * Hook to listen for tournament updates
 */
export const useTournamentSocket = (tournamentId: string | null, onUpdate: (data: TournamentUpdateEvent) => void) => {
  const socket = useSocket();

  useEffect(() => {
    if (!socket || !tournamentId) return;

    // Join tournament room
    socket.emit('join', `tournament:${tournamentId}`);

    socket.on('tournament:update', onUpdate);

    return () => {
      socket.off('tournament:update', onUpdate);
    };
  }, [socket, tournamentId, onUpdate]);
};
