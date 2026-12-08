import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { DashboardNav } from '../../dashboard/components/DashboardNav';
import { useState } from 'react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';

// All badge definitions — must match DB seed criteriaType values
const ALL_BADGES = [
  { criteriaType: 'FIRST_TEST',      name: 'First Steps',      icon: '🎯', description: 'Complete your first test',              rarity: 'common'    },
  { criteriaType: 'FAST_LEARNER',    name: 'Fast Learner',     icon: '⚡', description: 'Complete 10 lessons',                   rarity: 'common'    },
  { criteriaType: 'HIGH_SCORER',     name: 'High Achiever',    icon: '⭐', description: 'Score 90%+ on any test',                rarity: 'rare'      },
  { criteriaType: 'STREAK_7',        name: 'Week Warrior',     icon: '🔥', description: 'Maintain a 7-day activity streak',      rarity: 'rare'      },
  { criteriaType: 'TESTS_10',        name: 'Test Taker',       icon: '📝', description: 'Complete 10 tests',                     rarity: 'rare'      },
  { criteriaType: 'PERFECT_SCORE',   name: 'Perfect Score',    icon: '💯', description: 'Score 100% on any test',                rarity: 'epic'      },
  { criteriaType: 'TESTS_50',        name: 'Test Champion',    icon: '🏆', description: 'Complete 50 tests',                     rarity: 'epic'      },
  { criteriaType: 'STREAK_30',       name: 'Monthly Master',   icon: '🌟', description: 'Maintain a 30-day activity streak',     rarity: 'legendary' },
  { criteriaType: 'SUBJECT_MASTERY', name: 'Subject Master',   icon: '📐', description: 'Complete all lessons in a subject',     rarity: 'legendary' },
] as const;

type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

const RARITY_STYLES: Record<Rarity, { border: string; label: string; bg: string }> = {
  common:    { border: 'border-gray-300',   label: 'bg-gray-100 text-gray-600',     bg: 'bg-white' },
  rare:      { border: 'border-blue-400',   label: 'bg-blue-100 text-blue-700',     bg: 'bg-blue-50/30' },
  epic:      { border: 'border-purple-400', label: 'bg-purple-100 text-purple-700', bg: 'bg-purple-50/30' },
  legendary: { border: 'border-yellow-400', label: 'bg-yellow-100 text-yellow-700', bg: 'bg-yellow-50/30' },
};

// Generate last 30 days for streak calendar
function getLast30Days() {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

const BadgesStreaksPage = () => {
  const [activeTab, setActiveTab] = useState<'badges' | 'streaks'>('badges');

  const { data: profile, isLoading } = useQuery({
    queryKey: [QUERY_KEYS.PROFILE],
    queryFn: api.profile.get,
  });

  // Also fetch analytics to get test activity dates for the calendar
  const { data: analytics } = useQuery({
    queryKey: [QUERY_KEYS.ANALYTICS],
    queryFn: api.analytics.get,
  });

  const earnedBadges = Array.from(new Map((profile?.badges || []).map(b => [b.id, b])).values());
  const earnedNames = new Set(earnedBadges.map(b => b.name));
  const lockedBadges = ALL_BADGES.filter(b => !earnedNames.has(b.name));

  // Build activity set from performanceOverTime dates
  const activeDates = new Set(analytics?.performanceOverTime.map(p => p.date) || []);
  const last30 = getLast30Days();

  const currentStreak = profile?.currentStreak || 0;
  const longestStreak = profile?.longestStreak || 0;

  if (isLoading) {
    return (
      <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
        <DashboardNav />
        <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0">
          <div className="h-10 w-48 bg-gray-200 rounded animate-pulse" />
          <SkeletonCard /><SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:gap-8">
      <DashboardNav />
      <div className="flex-1 space-y-4 sm:space-y-6 px-3 sm:px-4 lg:px-0 pb-20 lg:pb-8">

        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-primary mb-1">{<AppIcon glyph="🏆" />} Badges & Streaks</h1>
          <p className="text-xs sm:text-sm text-gray-600">Earn badges by completing tests, lessons, and maintaining streaks</p>
        </motion.div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Badges Earned', value: earnedBadges.length, color: 'text-yellow-700' },
            { label: 'Current Streak', value: currentStreak, suffix: 'days', color: 'text-orange-600' },
            { label: 'Longest Streak', value: longestStreak, suffix: 'days', color: 'text-purple-600' },
          ].map(s => (
            <Card key={s.label} className="text-center">
              <p className={`text-2xl sm:text-3xl font-black ${s.color}`}>
                {s.value}
              </p>
              {s.suffix && <p className="text-xs text-gray-400">{s.suffix}</p>}
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </Card>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          <button onClick={() => setActiveTab('badges')}
            className={`pb-3 px-4 text-sm font-medium transition-all ${activeTab === 'badges' ? 'text-secondary border-b-2 border-secondary' : 'text-gray-600 hover:text-primary'}`}>
            {<AppIcon glyph="🎖️" />} Badges · {earnedBadges.length} earned
          </button>
          <button onClick={() => setActiveTab('streaks')}
            className={`pb-3 px-4 text-sm font-medium transition-all ${activeTab === 'streaks' ? 'text-secondary border-b-2 border-secondary' : 'text-gray-600 hover:text-primary'}`}>
            {<AppIcon glyph="🔥" />} Streaks & Activity
          </button>
        </div>

        {/* ── BADGES TAB ── */}
        {activeTab === 'badges' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Earned */}
            {earnedBadges.length > 0 && (
              <Card>
                <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="✨" />} Earned ({earnedBadges.length})</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                  {earnedBadges.map((earned, i) => {
                    const def = ALL_BADGES.find(b => b.name === earned.name);
                    const style = RARITY_STYLES[def?.rarity ?? 'common'];
                    return (
                      <motion.div key={earned.id}
                        initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                        className={`p-4 rounded-xl border-2 ${style.border} ${style.bg} text-center hover:shadow-md transition-all`}>
                        <div className="text-4xl mb-2"><AppIcon glyph={def?.icon || earned.icon || '🏅'} /></div>
                        <p className="text-xs font-bold text-primary mb-1">{earned.name}</p>
                        <p className="text-xs text-gray-500 mb-2 leading-tight">{earned.description || def?.description}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${style.label}`}>
                          {(def?.rarity ?? 'common').toUpperCase()}
                        </span>
                        <p className="text-xs text-gray-400 mt-2">{new Date(earned.earnedAt).toLocaleDateString()}</p>
                      </motion.div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* Locked */}
            <Card className="bg-gray-50/50">
              <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="🔒" />} Still to unlock ({lockedBadges.length})</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {lockedBadges.map((def, i) => {
                  const style = RARITY_STYLES[def.rarity];
                  return (
                    <motion.div key={def.criteriaType}
                      initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}
                      className={`p-4 rounded-xl border-2 ${style.border} bg-white opacity-55 hover:opacity-75 transition-all text-center`}>
                      <div className="text-4xl mb-2 grayscale"><AppIcon glyph={def.icon} /></div>
                      <p className="text-xs font-bold text-gray-600 mb-1">{def.name}</p>
                      <p className="text-xs text-gray-400 mb-2 leading-tight">{def.description}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${style.label}`}>
                        {def.rarity.toUpperCase()}
                      </span>
                    </motion.div>
                  );
                })}
              </div>
            </Card>
          </motion.div>
        )}

        {/* ── STREAKS TAB ── */}
        {activeTab === 'streaks' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

            {/* Streak cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="bg-gradient-to-br from-orange-50 to-red-50 border-2 border-orange-200">
                <div className="flex items-center gap-4">
                  <span className="text-5xl">{<AppIcon glyph="🔥" />}</span>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Current Streak</p>
                    <p className="text-4xl font-black text-orange-600">{currentStreak}</p>
                    <p className="text-xs text-gray-600">consecutive days</p>
                    {currentStreak > 0 && (
                      <p className="text-xs text-orange-600 font-medium mt-1">Keep it alive today! {<AppIcon glyph="💪" />}</p>
                    )}
                    {currentStreak === 0 && (
                      <p className="text-xs text-gray-500 mt-1">Complete a test or lesson to start</p>
                    )}
                  </div>
                </div>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200">
                <div className="flex items-center gap-4">
                  <span className="text-5xl">{<AppIcon glyph="🌟" />}</span>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Longest Streak</p>
                    <p className="text-4xl font-black text-purple-600">{longestStreak}</p>
                    <p className="text-xs text-gray-600">consecutive days</p>
                    {longestStreak >= 7 && <p className="text-xs text-purple-600 font-medium mt-1">Week Warrior badge earned! {<AppIcon glyph="🔥" />}</p>}
                    {longestStreak >= 30 && <p className="text-xs text-yellow-600 font-medium">Monthly Master badge earned! {<AppIcon glyph="🌟" />}</p>}
                  </div>
                </div>
              </Card>
            </div>

            {/* Activity calendar — last 30 days */}
            <Card>
              <h2 className="text-base font-bold text-primary mb-1">{<AppIcon glyph="📅" />} Activity — Last 30 Days</h2>
              <p className="text-xs text-gray-500 mb-4">Green = test completed that day</p>
              <div className="grid grid-cols-10 gap-1.5">
                {last30.map(date => {
                  const isActive = activeDates.has(date);
                  const isToday = date === new Date().toISOString().split('T')[0];
                  return (
                    <div key={date} title={date}
                      className={`aspect-square rounded-md transition-all ${
                        isActive ? 'bg-emerald-500' :
                        isToday ? 'bg-orange-200 ring-2 ring-orange-400' :
                        'bg-gray-100'
                      }`} />
                  );
                })}
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-500" /> Active</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-orange-200 ring-1 ring-orange-400" /> Today</div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-gray-100" /> Inactive</div>
              </div>
            </Card>

            {/* Activity stats */}
            <Card>
              <h2 className="text-base font-bold text-primary mb-4">{<AppIcon glyph="📊" />} Activity Summary</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Tests Taken', value: profile?.stats?.totalTests || 0, icon: '📝', color: 'text-blue-600' },
                  { label: 'Lessons Done', value: profile?.stats?.completedLessons || 0, icon: '📖', color: 'text-green-600' },
                  { label: 'Active Days', value: activeDates.size, icon: '📅', color: 'text-purple-600' },
                  { label: 'Badges', value: earnedBadges.length, icon: '🏅', color: 'text-yellow-600' },
                ].map(s => (
                  <div key={s.label} className="text-center bg-gray-50 rounded-xl p-3">
                    <p className="text-xl mb-1"><AppIcon glyph={s.icon} /></p>
                    <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            </Card>

            {/* How streaks work */}
            <Card className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200">
              <h3 className="text-sm font-bold text-primary mb-3">{<AppIcon glyph="💡" />} How Streaks Work</h3>
              <ul className="space-y-2 text-xs text-gray-700">
                {[
                  'Complete at least one test or lesson each day to maintain your streak',
                  'Streaks are tracked in UTC — activity resets at midnight UTC',
                  'Missing a day resets your streak back to 1',
                  '7-day streak → Week Warrior badge',
                  '30-day streak → Monthly Master badge',
                ].map((tip, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-secondary mt-0.5 flex-shrink-0">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default BadgesStreaksPage;
