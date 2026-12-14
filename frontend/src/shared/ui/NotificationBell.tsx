import { AppIcon } from './AppIcon';
import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../services/api';
import { useNotificationSocket } from '../hooks/useSocket';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'achievement';
  icon: string;
  read: boolean;
  createdAt: string;
}

type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const getBrowserNotificationPermission = (): BrowserNotificationPermission =>
  typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';

const getTimeAgo = (dateStr: string) => {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

export const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [browserPermission, setBrowserPermission] = useState<BrowserNotificationPermission>(getBrowserNotificationPermission);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications'],
    queryFn: api.notifications.getAll,
    refetchOnWindowFocus: true,
    staleTime: 15_000,
    refetchInterval: isOpen ? 15_000 : 60_000,
  });

  // Real-time notification updates via socket
  const handleNewNotification = useCallback((notification: Notification) => {
    queryClient.setQueryData<Notification[]>(['notifications'], (existing = []) => {
      if (existing.some((item) => item.id === notification.id)) return existing;
      return [notification, ...existing];
    });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });

    // Optional: Show browser notification if permission granted
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState === 'hidden') {
      const browserNotification = new Notification(notification.title, {
        body: notification.message,
        icon: '/logo.svg',
      });
      browserNotification.onclick = () => {
        window.focus();
        setIsOpen(true);
        browserNotification.close();
      };
    }
  }, [queryClient]);

  useNotificationSocket(handleNewNotification);

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.notifications.markRead(id),
    onSuccess: (_, id) =>
      queryClient.setQueryData<Notification[]>(['notifications'], (items = []) =>
        items.map((item) => (item.id === id ? { ...item, read: true } : item)),
      ),
    onError: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: api.notifications.markAllRead,
    onSuccess: () =>
      queryClient.setQueryData<Notification[]>(['notifications'], (items = []) =>
        items.map((item) => ({ ...item, read: true })),
      ),
    onError: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.notifications.delete(id),
    onSuccess: (_, id) =>
      queryClient.setQueryData<Notification[]>(['notifications'], (items = []) =>
        items.filter((item) => item.id !== id),
      ),
    onError: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const clearAllMutation = useMutation({
    mutationFn: api.notifications.deleteAll,
    onSuccess: () => queryClient.setQueryData<Notification[]>(['notifications'], () => []),
    onError: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const enableBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      setBrowserPermission('unsupported');
      return;
    }
    const permission = await Notification.requestPermission();
    setBrowserPermission(permission);
  };

  const getTypeBg = (type: string) => {
    switch (type) {
      case 'achievement': return 'bg-yellow-50/40';
      case 'success': return 'bg-green-50/40';
      case 'warning': return 'bg-orange-50/40';
      default: return 'bg-blue-50/30';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-primary hover:text-secondary transition-smooth rounded-lg hover:bg-gray-100"
        aria-label="Notifications"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </motion.span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-[80vh] flex flex-col"
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-primary">Notifications</h3>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllReadMutation.mutate()}
                    className="text-xs text-secondary hover:underline"
                    disabled={markAllReadMutation.isPending}
                  >
                    Mark all as read
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={() => clearAllMutation.mutate()}
                    className="text-xs font-semibold text-rose-600 hover:underline disabled:opacity-50"
                    disabled={clearAllMutation.isPending}
                  >
                    {clearAllMutation.isPending ? 'Clearing…' : 'Clear all'}
                  </button>
                )}
              </div>
            </div>

            <div className="border-b border-gray-100 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-800">Browser alerts</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {browserPermission === 'granted' ? 'Enabled for this browser.'
                      : browserPermission === 'denied' ? 'Blocked by browser settings.'
                      : browserPermission === 'unsupported' ? 'Not supported by this browser.'
                      : 'Get alerts while AptiIQ is open in another tab.'}
                  </p>
                </div>
                {browserPermission === 'default' && (
                  <button type="button" onClick={() => { void enableBrowserNotifications(); }} className="min-h-9 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500">
                    Enable
                  </button>
                )}
              </div>
              {browserPermission === 'denied' && <p className="mt-2 text-xs text-slate-500">To turn them on, allow notifications for AptiIQ in your browser’s site settings.</p>}
            </div>

            {/* List */}
            <div className="overflow-y-auto flex-1">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <div className="text-4xl mb-2">{<AppIcon glyph="🔔" />}</div>
                  <p className="font-semibold text-slate-700">You’re all caught up</p>
                  <p className="mt-1 text-sm text-slate-500">New updates will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {notifications.map((notification) => (
                    <motion.div
                      key={notification.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`p-4 transition-smooth group ${
                        notification.read ? 'bg-white opacity-75 hover:opacity-100' : getTypeBg(notification.type)
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="text-2xl flex-shrink-0"><AppIcon glyph={notification.icon} /></div>
                        <button type="button" className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
                          aria-label={notification.read ? `${notification.title}. ${notification.message}` : `Mark as read: ${notification.title}. ${notification.message}`}
                          onClick={() => {
                            if (!notification.read) markReadMutation.mutate(notification.id);
                          }}>
                          <span className="mb-1 flex items-start gap-2">
                            <span className="flex-1 font-semibold text-primary text-sm">{notification.title}</span>
                            {!notification.read && (
                              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-secondary" aria-label="Unread" />
                            )}
                          </span>
                          <span className="mb-1 block text-sm text-gray-600">{notification.message}</span>
                          <span className="block text-xs text-gray-400">{getTimeAgo(notification.createdAt)}</span>
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate(notification.id)}
                          aria-label={`Dismiss ${notification.title}`}
                          className="min-h-8 min-w-8 shrink-0 rounded-md text-gray-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 text-xs transition-colors"
                          title="Dismiss notification"
                        >
                          ×
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {notifications.length > 0 && (
              <div className="p-3 border-t border-gray-200 text-center">
                <span className="text-sm text-gray-500">
                  {unreadCount > 0
                    ? `${unreadCount} unread · ${notifications.length} recent`
                    : `${notifications.length} recent notification${notifications.length !== 1 ? 's' : ''}`}
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
