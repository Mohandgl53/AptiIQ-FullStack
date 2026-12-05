import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/features/auth/store/authStore';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000';

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { user } = useAuthStore();

  useEffect(() => {
    if (!user) return;

    // Create socket connection
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id);
      // Join user-specific room
      socket.emit('join', user.id);
    });

    socket.on('disconnect', () => {
      console.log('❌ Socket disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  return socketRef.current;
};

/**
 * Hook to listen for new notifications
 */
export const useNotificationSocket = (onNotification: (notification: any) => void) => {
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
export const useLeaderboardSocket = (tournamentId: string | null, onUpdate: (leaderboard: any[]) => void) => {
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
export const useGlobalLeaderboardSocket = (onUpdate: (leaderboard: any[]) => void) => {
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
export const useTestSubmissionSocket = (onSubmission: (submission: any) => void) => {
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
export const useTestGradedSocket = (onGraded: (result: any) => void) => {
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
export const useTournamentSocket = (tournamentId: string | null, onUpdate: (data: any) => void) => {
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
