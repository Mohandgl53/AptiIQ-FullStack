import { AppIcon } from '../../../shared/ui/AppIcon';
import { useQuery } from '@tanstack/react-query';
import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { useGlobalLeaderboardSocket } from '../../../shared/hooks/useSocket';
import type { FilterType, LeaderboardEntry } from '../../../shared/types';

const LeaderboardPage = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<FilterType>('national');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: [QUERY_KEYS.LEADERBOARD, filter],
    queryFn: () => api.leaderboard.get(filter === 'national' ? 'national' : 'college'),
  });

  // Real-time leaderboard updates via socket
  const handleLeaderboardUpdate = useCallback((leaderboard: LeaderboardEntry[]) => {
    void leaderboard;
    // Refetch to get latest data
    refetch();
  }, [refetch]);

  useGlobalLeaderboardSocket(handleLeaderboardUpdate);

  const entries = data?.entries || [];
  const myEntry = data?.myEntry || null;

  const filteredData = entries.filter(e =>
    e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (e.college || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getRankBadgeColor = (rank: number) => {
    if (rank === 1) return 'bg-amber-100 text-amber-950 ring-amber-300';
    if (rank === 2) return 'bg-slate-100 text-slate-800 ring-slate-300';
    if (rank === 3) return 'bg-orange-100 text-orange-950 ring-orange-300';
    if (rank <= 10) return 'bg-violet-50 text-violet-800 ring-violet-200';
    if (rank <= 50) return 'bg-sky-50 text-sky-800 ring-sky-200';
    return 'bg-gray-100 text-gray-700 ring-gray-200';
  };

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 90) return 'text-green-600';
    if (accuracy >= 75) return 'text-blue-600';
    if (accuracy >= 60) return 'text-orange-600';
    return 'text-red-600';
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="h-10 w-64 bg-gray-200 rounded animate-pulse" />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-4xl font-bold text-primary mb-2"><AppIcon glyph="leaderboard" /> Leaderboard</h1>
            <p className="text-gray-600">Compete with the best minds across the nation</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant={filter === 'national' ? 'primary' : 'outline'}
              onClick={() => setFilter('national')}
            >
              {<AppIcon glyph="🇮🇳" />} National
            </Button>
            <Button
              variant={filter === 'college' ? 'primary' : 'outline'}
              onClick={() => setFilter('college')}
            >
              {<AppIcon glyph="🎓" />} My College
            </Button>
          </div>
        </div>
      </motion.div>

      <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <AppIcon glyph="help" size={18} />
        <p><span className="font-semibold">In development.</span> Leaderboard rankings and related features are still being refined; displayed results may change.</p>
      </div>

      {/* Stats Overview */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">{data?.totalParticipants || 0}</p>
              <p className="text-sm text-gray-600">Total Participants</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-secondary">{entries[0]?.score || 0}</p>
              <p className="text-sm text-gray-600">Top Score</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-accent">
                {entries.length > 0
                  ? Math.round(entries.reduce((a, e) => a + e.accuracy, 0) / entries.length)
                  : 0}%
              </p>
              <p className="text-sm text-gray-600">Avg Accuracy</p>
            </div>
            <div className="text-center">
              <p className="text-3xl font-bold text-primary">
                {entries.length > 0
                  ? Math.round(entries.reduce((a, e) => a + e.testsCompleted, 0) / entries.length)
                  : 0}
              </p>
              <p className="text-sm text-gray-600">Avg Tests</p>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Your Rank */}
      {myEntry && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <h2 className="text-2xl font-bold text-primary mb-4">{<AppIcon glyph="📍" />} Your Rank</h2>
          <Card className="border-4 border-secondary bg-gradient-to-br from-purple-50 to-blue-50 shadow-xl">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0">
                <div className={`flex h-24 w-24 flex-col items-center justify-center rounded-3xl ring-2 ring-inset ${getRankBadgeColor(myEntry.rank)}`}>
                  <span className="text-[10px] font-bold uppercase tracking-[.18em] opacity-70">Your rank</span>
                  <span className="mt-1 text-3xl font-extrabold">#{myEntry.rank}</span>
                </div>
              </div>
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-2xl font-bold text-primary mb-1">{myEntry.name}</h3>
                {myEntry.college && (
                  <p className="text-sm text-gray-600 mb-4">{<AppIcon glyph="🎓" />} {myEntry.college}</p>
                )}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-600 mb-1">Score</p>
                    <p className="text-2xl font-bold text-secondary">{myEntry.score}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-600 mb-1">Tests</p>
                    <p className="text-2xl font-bold text-primary">{myEntry.testsCompleted}</p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-center">
                    <p className="text-xs text-gray-600 mb-1">Accuracy</p>
                    <p className={`text-2xl font-bold ${getAccuracyColor(myEntry.accuracy)}`}>{myEntry.accuracy}%</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {/* No data state */}
      {entries.length === 0 && (
        <Card className="text-center py-12">
          <p className="text-5xl mb-4">{<AppIcon glyph="🏆" />}</p>
          <h3 className="text-xl font-bold text-primary mb-2">No rankings yet</h3>
          <p className="text-gray-600 mb-6">
            {filter === 'college'
              ? "No one from your college has completed a test yet. Be the first!"
              : "Complete tests to appear on the leaderboard!"}
          </p>
          <Button variant="primary" onClick={() => navigate('/test')}>Take a Test →</Button>
        </Card>
      )}

      {/* Search */}
      {entries.length > 0 && (
        <Card>
          <div className="flex items-center gap-3">
            <span className="text-2xl">{<AppIcon glyph="🔍" />}</span>
            <input
              type="text"
              placeholder="Search by name or college..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-secondary"
            />
            {searchQuery && (
              <Button variant="outline" size="sm" onClick={() => setSearchQuery('')}>Clear</Button>
            )}
          </div>
        </Card>
      )}

      {/* Full Table */}
      {filteredData.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-primary">{<AppIcon glyph="📊" />} Complete Rankings</h2>
              <Badge variant="secondary">{filteredData.length} Results</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-gray-200 bg-gray-50">
                    <th className="text-left py-4 px-4 font-bold text-primary">Rank</th>
                    <th className="text-left py-4 px-4 font-bold text-primary">Participant</th>
                    <th className="text-left py-4 px-4 font-bold text-primary">College</th>
                    <th className="text-center py-4 px-4 font-bold text-primary">Score</th>
                    <th className="text-center py-4 px-4 font-bold text-primary">Tests</th>
                    <th className="text-center py-4 px-4 font-bold text-primary">Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence mode="popLayout">
                    {filteredData.map((entry, index) => (
                      <motion.tr
                        key={entry.userId}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        transition={{ delay: index * 0.02 }}
                        className={`border-b border-gray-100 transition-colors hover:bg-slate-50 ${entry.rank === 1 ? 'bg-amber-50/60' : entry.rank === 2 ? 'bg-slate-50/80' : entry.rank === 3 ? 'bg-orange-50/50' : ''}`}
                      >
                        <td className="py-4 px-4">
                          <span className={`inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2 font-bold text-sm ring-1 ${getRankBadgeColor(entry.rank)}`}>
                            #{entry.rank}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-blue-500 flex items-center justify-center text-white font-bold">
                              {entry.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-bold text-primary">{entry.name}</p>
                              {entry.rank <= 10 && (
                                <span className="text-xs text-purple-600 font-medium">{<AppIcon glyph="⭐" />} Top Performer</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-gray-700">{entry.college || '—'}</td>
                        <td className="py-4 px-4 text-center">
                          <Badge variant="secondary" className="text-base font-bold">{entry.score}</Badge>
                        </td>
                        <td className="py-4 px-4 text-center font-medium">{entry.testsCompleted}</td>
                        <td className="py-4 px-4 text-center">
                          <span className={`text-lg font-bold ${getAccuracyColor(entry.accuracy)}`}>
                            {entry.accuracy}%
                          </span>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      )}

      {/* CTA */}
      <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 text-center">
        <p className="text-2xl mb-2">{<AppIcon glyph="🎯" />}</p>
        <p className="text-lg font-bold text-primary mb-2">Want to climb the ranks?</p>
        <p className="text-gray-600 mb-4">Complete more tests and improve your accuracy to reach the top!</p>
        <Button variant="primary" onClick={() => navigate('/test')}>Take a Test Now →</Button>
      </Card>
    </div>
  );
};

export default LeaderboardPage;
