import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToastStore } from '../hooks/useToast';
import type { ToastType } from '../hooks/useToast';

const TOAST_DURATION = 4000;

const CONFIG: Record<ToastType, {
  icon: string;
  bar: string;
  border: string;
  iconBg: string;
  label: string;
}> = {
  success: {
    icon: '✓',
    bar: 'bg-emerald-400',
    border: 'border-emerald-400/30',
    iconBg: 'bg-emerald-500',
    label: 'Success',
  },
  error: {
    icon: '✕',
    bar: 'bg-red-400',
    border: 'border-red-400/30',
    iconBg: 'bg-red-500',
    label: 'Error',
  },
  warning: {
    icon: '!',
    bar: 'bg-amber-400',
    border: 'border-amber-400/30',
    iconBg: 'bg-amber-500',
    label: 'Warning',
  },
  info: {
    icon: 'i',
    bar: 'bg-violet-400',
    border: 'border-violet-400/30',
    iconBg: 'bg-violet-500',
    label: 'Info',
  },
};

interface ToastItemProps {
  id: string;
  message: string;
  type: ToastType;
  onRemove: (id: string) => void;
}

const ToastItem = ({ id, message, type, onRemove }: ToastItemProps) => {
  const [progress, setProgress] = useState(100);
  const cfg = CONFIG[type];

  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, 100 - (elapsed / TOAST_DURATION) * 100);
      setProgress(remaining);
      if (remaining === 0) clearInterval(interval);
    }, 16);
    return () => clearInterval(interval);
  }, []);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -20, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.88, y: -10 }}
      transition={{ type: 'spring', stiffness: 400, damping: 28 }}
      className={`
        relative overflow-hidden w-[340px] max-w-[calc(100vw-2rem)]
        bg-[#1a1a2e]/95 backdrop-blur-xl
        border ${cfg.border}
        rounded-2xl shadow-2xl
        flex items-start gap-3 p-4
      `}
    >
      {/* Left icon */}
      <div className={`${cfg.iconBg} w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5`}>
        <span className="text-white text-sm font-bold leading-none">{cfg.icon}</span>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-0.5">{cfg.label}</p>
        <p className="text-sm text-white leading-snug">{message}</p>
      </div>

      {/* Close button */}
      <button
        onClick={() => onRemove(id)}
        className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 transition-colors mt-0.5"
        aria-label="Dismiss"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {/* Progress bar */}
      <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5">
        <motion.div
          className={`h-full ${cfg.bar} rounded-full`}
          initial={{ width: '100%' }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.016, ease: 'linear' }}
        />
      </div>
    </motion.div>
  );
};

export const ToastContainer = () => {
  const toasts = useToastStore(s => s.toasts);
  const removeToast = useToastStore(s => s.removeToast);

  return (
    <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2 items-end pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map(toast => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem
              id={toast.id}
              message={toast.message}
              type={toast.type}
              onRemove={removeToast}
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
};
