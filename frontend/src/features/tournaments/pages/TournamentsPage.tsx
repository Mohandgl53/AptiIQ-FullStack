import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Badge } from '../../../shared/ui/Badge';
import { SkeletonCard } from '../../../shared/ui/Skeleton';
import { api } from '../../../services/api';
import { useToast } from '../../../shared/hooks/useToast';
import { useTournamentSocket } from '../../../shared/hooks/useSocket';

type TournamentFilter = 'all' | 'world' | 'country' | 'region' | 'state' | 'company' | 'college';
type StatusFilter = 'all' | 'upcoming' | 'ongoing' | 'completed';

const TournamentsPage = () => {
  const toast = useToast();
  const qc = useQueryClient();
  const [levelFilter, setLevelFilter] = useState<TournamentFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const { data: tournaments = [], isLoading } = useQuery({
    queryKey: ['tournaments', levelFilter, statusFilter],
    queryFn: () => api.tournaments.getAll(levelFilter, statusFilter),
  });

  const registerMutation = useMutation({
    mutationFn: (id: string) => api.tournaments.register(id),
    onSuccess: () => {
      toast.success('Registered successfully!');
      qc.invalidateQueries({ queryKey: ['tournaments'] });
    },
    onError: (err: Error & { response?: { data?: { error?: string } } }) => {
      toast.error(err?.response?.data?.error || 'Registration failed');
    },
  });

  // Real-time tournament updates via socket
  const handleTournamentUpdate = useCallback((data: { type: string; participantCount?: number }) => {
    console.log('🏆 Tournament update received:', data);
    // Invalidate tournaments query to refetch and show updated data
    qc.invalidateQueries({ queryKey: ['tournaments'] });
  }, [qc]);

  // Listen for updates on all tournaments (we'll join specific rooms when viewing details)
  // For now, just listen to general tournament updates
  useTournamentSocket(null, handleTournamentUpdate);

  const getOrganizerIcon = (type: string) => {
    const icons: Record<string, string> = {
      world: '🌍', country: '🇮🇳', region: '🗺️', state: '📍', company: '🏢', college: '🎓',
    };
    return icons[type] || '🏆';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return 'bg-blue-100 text-blue-700 border-blue-300';
      case 'ongoing': return 'bg-green-100 text-green-700 border-green-300';
      case 'completed': return 'bg-gray-100 text-gray-700 border-gray-300';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'beginner': return 'bg-green-100 text-green-700';
      case 'intermediate': return 'bg-yellow-100 text-yellow-700';
      case 'advanced': return 'bg-orange-100 text-orange-700';
      case 'expert': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const activeTournaments = tournaments.filter(t => t.status === 'ongoing').length;
  const registeredCount = tournaments.filter(t => t.isRegistered).length;
  const totalParticipants = tournaments.reduce((sum, t) => sum + (t.participants ?? 0), 0);

  return (
    <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8 px-3 sm:px-4 lg:px-0">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary mb-2">{<AppIcon glyph="🏆" />} Tournaments</h1>
        <p className="text-sm text-gray-600">Compete globally, earn prizes, and showcase your skills</p>
      </motion.div>

      <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <AppIcon glyph="help" size={18} />
        <p><span className="font-semibold">Tournaments are in development.</span> Participation, rankings and related features are being refined and may change.</p>
      </div>

      {/* Stats Banner */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-purple-600 mb-1">{activeTournaments}</p>
              <p className="text-xs sm:text-sm text-gray-600">Active Tournaments</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-blue-600 mb-1">{registeredCount}</p>
              <p className="text-xs sm:text-sm text-gray-600">Registered</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-green-600 mb-1">{tournaments.length}</p>
              <p className="text-xs sm:text-sm text-gray-600">Total Tournaments</p>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-bold text-orange-600 mb-1">{totalParticipants}</p>
              <p className="text-xs sm:text-sm text-gray-600">Total Participants</p>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Tournament Level</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All', icon: '🌟' },
                  { value: 'world', label: 'World', icon: '🌍' },
                  { value: 'country', label: 'Country', icon: '🇮🇳' },
                  { value: 'region', label: 'Region', icon: '🗺️' },
                  { value: 'state', label: 'State', icon: '📍' },
                  { value: 'company', label: 'Company', icon: '🏢' },
                  { value: 'college', label: 'College', icon: '🎓' },
                ].map(f => (
                  <Button key={f.value} variant={levelFilter === f.value ? 'primary' : 'outline'} size="sm"
                    onClick={() => setLevelFilter(f.value as TournamentFilter)}>
                    <AppIcon glyph={f.icon} /> {f.label}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Status</p>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'All' },
                  { value: 'upcoming', label: 'Upcoming' },
                  { value: 'ongoing', label: 'Ongoing' },
                  { value: 'completed', label: 'Completed' },
                ].map(f => (
                  <Button key={f.value} variant={statusFilter === f.value ? 'secondary' : 'outline'} size="sm"
                    onClick={() => setStatusFilter(f.value as StatusFilter)}>
                    {f.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Tournaments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <AnimatePresence mode="popLayout">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          ) : tournaments.length > 0 ? (
            tournaments.map((tournament, index) => (
              <motion.div key={tournament.id}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: index * 0.05 }} layout>
                <Card hover className="h-full flex flex-col">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-3xl"><AppIcon glyph={getOrganizerIcon(tournament.organizerType)} /></span>
                      <div>
                        <p className="text-xs text-gray-500 uppercase tracking-wide">{tournament.organizerType}</p>
                        <p className="text-sm font-medium text-gray-700">{tournament.organizer}</p>
                      </div>
                    </div>
                    <div className={`px-2 py-1 rounded text-xs font-medium border ${getStatusColor(tournament.status)}`}>
                      {tournament.status}
                    </div>
                  </div>

                  <h3 className="text-lg sm:text-xl font-bold text-primary mb-2 line-clamp-2">{tournament.name}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2 flex-1">{tournament.description}</p>

                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getLevelColor(tournament.level)}`}>
                      {tournament.level}
                    </span>
                    {tournament.tags.slice(0, 2).map((tag, i) => (
                      <Badge key={i} variant="secondary" size="sm">{tag}</Badge>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                    <div className="flex items-center gap-2">
                      <span>{<AppIcon glyph="💰" />}</span><span className="text-gray-700 font-medium">{tournament.prizePool}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>{<AppIcon glyph="👥" />}</span>
                      <span className="text-gray-700">
                        {tournament.participants}{tournament.maxParticipants ? `/${tournament.maxParticipants}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>{<AppIcon glyph="⏱️" />}</span><span className="text-gray-700">{tournament.duration} min</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>{<AppIcon glyph="❓" />}</span><span className="text-gray-700">{tournament.questionsCount} Qs</span>
                    </div>
                  </div>

                  <div className="text-xs text-gray-600 mb-4 space-y-1">
                    <div className="flex items-center gap-2">
                      <span>{<AppIcon glyph="📅" />}</span>
                      <span>{new Date(tournament.startDate).toLocaleDateString()} — {new Date(tournament.endDate).toLocaleDateString()}</span>
                    </div>
                    {tournament.status === 'upcoming' && (
                      <div className="flex items-center gap-2">
                        <span>{<AppIcon glyph="⏰" />}</span>
                        <span>Register by: {new Date(tournament.registrationDeadline).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-auto">
                    {tournament.isRegistered ? (
                      <Button variant="secondary" className="w-full" disabled>{<AppIcon glyph="✅" />} Registered</Button>
                    ) : tournament.status === 'completed' ? (
                      <Button variant="outline" className="w-full" disabled>View Results</Button>
                    ) : (
                      <Button variant="primary" className="w-full"
                        onClick={() => registerMutation.mutate(tournament.id)}
                        isLoading={registerMutation.isPending}>
                        {tournament.status === 'ongoing' ? 'Join Now' : 'Register Now'}
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))
          ) : (
            <div className="col-span-full">
              <Card className="text-center py-12">
                <p className="text-4xl mb-4">{<AppIcon glyph="🏆" />}</p>
                <p className="text-xl text-gray-600 mb-2">No tournaments yet</p>
                <p className="text-sm text-gray-500">Check back soon for upcoming competitions!</p>
              </Card>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Featured Prizes */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <h2 className="text-xl sm:text-2xl font-bold text-primary mb-4">{<AppIcon glyph="🎁" />} Featured Prizes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {[
            { icon: '🥇', title: 'Cash Prizes', desc: 'Win cash rewards in top tournaments' },
            { icon: '🏆', title: 'Exclusive Badges', desc: 'Earn rare badges for your profile' },
            { icon: '💼', title: 'Job Opportunities', desc: 'Get noticed by top companies' },
          ].map((item, i) => (
            <Card key={i} hover className="text-center">
              <div className="text-4xl sm:text-5xl mb-3"><AppIcon glyph={item.icon} /></div>
              <h3 className="text-base sm:text-lg font-bold text-primary mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600">{item.desc}</p>
            </Card>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default TournamentsPage;
