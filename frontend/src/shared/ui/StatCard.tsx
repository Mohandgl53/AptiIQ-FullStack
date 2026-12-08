import { motion } from 'framer-motion';
import { Card } from './Card';

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: string;
  trend?: 'up' | 'down';
  trendValue?: string;
}

export const StatCard = ({ title, value, icon, trend, trendValue }: StatCardProps) => {
  const tones: Record<string, string> = {
    '📝': 'bg-sky-50/80 border-sky-100', '📊': 'bg-teal-50/80 border-teal-100',
    '📈': 'bg-cyan-50/80 border-cyan-100', '🎯': 'bg-rose-50/80 border-rose-100',
    '🏆': 'bg-amber-50/80 border-amber-100', '👥': 'bg-indigo-50/80 border-indigo-100',
    '🎓': 'bg-violet-50/80 border-violet-100',
  };
  return (
    <Card hover className={`border ${tones[icon ?? ''] ?? 'bg-sky-50/60 border-sky-100'}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-600 mb-1">{title}</p>
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold text-primary"
          >
            {value}
          </motion.p>
          {trendValue && (
            <p className={`text-sm mt-1 ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
              {trend === 'up' ? '↑' : '↓'} {trendValue}
            </p>
          )}
        </div>
        {icon && (
          <span className="text-4xl"><AppIcon glyph={icon} /></span>
        )}
      </div>
    </Card>
  );
};
import { AppIcon } from './AppIcon';
