import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, LockOpen, Search, Trash2, UserRound } from 'lucide-react';
import { api } from '../../../services/api';
import { useAuthStore } from '../../auth/store/authStore';
import { useToast } from '../../../shared/hooks/useToast';
import { ConfirmDialog } from '../../../shared/ui/ConfirmDialog';
import { btnDanger, btnSoft, cardCls, eyebrow, h2Cls, inputCls, roleChip, sectionLead } from './adminStyles';

type AdminUser = Awaited<ReturnType<typeof api.admin.getUsers>>[number];

const ROLE_OPTIONS = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'TEACHER', label: 'Teacher' },
  { value: 'ADMIN', label: 'Admin' },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?';

const isBlocked = (user: AdminUser) => !!user.lockedUntil && new Date(user.lockedUntil) > new Date();

export function AdminUsers() {
  const qc = useQueryClient();
  const toast = useToast();
  const me = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: users = [], isLoading, isError, error } = useQuery({
    queryKey: ['admin-users', debouncedSearch, roleFilter],
    queryFn: () => api.admin.getUsers(debouncedSearch || undefined, roleFilter || undefined),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['admin-users'] });
    qc.invalidateQueries({ queryKey: ['admin-stats'] });
  };

  const blockUser = useMutation({
    mutationFn: (id: string) => api.admin.blockUser(id),
    onSuccess: () => {
      invalidate();
      toast.success('Account blocked');
    },
    onError: () => toast.error('Could not block this account'),
  });

  const unblockUser = useMutation({
    mutationFn: (id: string) => api.admin.unblockUser(id),
    onSuccess: () => {
      invalidate();
      toast.success('Account unblocked');
    },
    onError: () => toast.error('Could not unblock this account'),
  });

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.admin.changeUserRole(id, role),
    onSuccess: () => {
      invalidate();
      toast.success('Role updated');
    },
    onError: () => toast.error('Could not change the role'),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => api.admin.deleteUser(id),
    onSuccess: () => {
      invalidate();
      setPendingDelete(null);
      toast.success('Account deleted');
    },
    onError: () => toast.error('Could not delete this account'),
  });

  const visibleUsers = useMemo(
    () => (blockedOnly ? users.filter(isBlocked) : users),
    [users, blockedOnly]
  );

  const blockedCount = users.filter(isBlocked).length;

  return (
    <div className="space-y-5">
      <div>
        <p className={eyebrow}>People</p>
        <h1 className={h2Cls}>Users</h1>
        <p className={sectionLead}>Search accounts, change roles, block access or delete a user completely.</p>
      </div>

      <div className={`${cardCls} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
        <div className="relative flex-1">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or email…"
            className={`${inputCls} pl-9`}
            aria-label="Search users"
          />
        </div>
        <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className={`${inputCls} sm:w-44`} aria-label="Filter by role">
          <option value="">All roles</option>
          {ROLE_OPTIONS.map((role) => (
            <option key={role.value} value={role.value}>{role.label}</option>
          ))}
        </select>
        <label className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E5DDD0] bg-white px-3 text-sm font-medium text-slate-700">
          <input type="checkbox" checked={blockedOnly} onChange={(event) => setBlockedOnly(event.target.checked)} />
          Blocked only {blockedCount > 0 && <span className="rounded-full bg-rose-100 px-1.5 text-[11px] font-bold text-rose-800">{blockedCount}</span>}
        </label>
      </div>

      {isError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Could not load users: {(error as Error)?.message}
        </div>
      )}

      <div className={`${cardCls} overflow-hidden`}>
        <div className="flex items-center justify-between border-b border-[#E5DDD0]/70 px-4 py-3">
          <p className="text-sm font-bold text-slate-900">
            {isLoading ? 'Loading accounts…' : `${visibleUsers.length} account${visibleUsers.length === 1 ? '' : 's'}`}
          </p>
          <span className="text-xs text-slate-500">Newest first</span>
        </div>

        {isLoading ? (
          <div className="space-y-2 p-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <UserRound size={30} className="mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No accounts match this filter</p>
            <p className="mt-1 text-xs text-slate-500">Try a different search or role.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#E5DDD0]/60">
            {visibleUsers.map((user) => {
              const blocked = isBlocked(user);
              const isMe = me?.id === user.id;
              return (
                <li key={user.id} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-bold text-amber-900 ring-1 ring-amber-200">
                      {initials(user.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold text-slate-900">
                        {user.name}
                        {isMe && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">You</span>}
                        {blocked && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            <Lock size={10} /> Blocked
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>

                  <div className="hidden w-28 shrink-0 text-xs text-slate-500 md:block">
                    <p className="font-semibold text-slate-700">{user._count.tests} tests</p>
                    <p>Joined {new Date(user.createdAt).toLocaleDateString()}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <select
                      value={user.role}
                      onChange={(event) => changeRole.mutate({ id: user.id, role: event.target.value })}
                      disabled={isMe || changeRole.isPending}
                      aria-label={`Role for ${user.name}`}
                      className={`h-8 rounded-lg border border-[#E5DDD0] bg-white px-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-300 disabled:opacity-45 ${roleChip(user.role).replace(/inline-flex items-center gap-1 /, '')}`}
                    >
                      {ROLE_OPTIONS.map((role) => (
                        <option key={role.value} value={role.value}>{role.label}</option>
                      ))}
                    </select>

                    {blocked ? (
                      <button type="button" className={btnSoft} onClick={() => unblockUser.mutate(user.id)} disabled={unblockUser.isPending || isMe}>
                        <LockOpen size={13} /> Unblock
                      </button>
                    ) : (
                      <button type="button" className={btnSoft} onClick={() => blockUser.mutate(user.id)} disabled={blockUser.isPending || isMe}>
                        <Lock size={13} /> Block
                      </button>
                    )}
                    <button type="button" className={btnDanger} onClick={() => setPendingDelete(user)} disabled={isMe}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!pendingDelete}
        title={pendingDelete ? `Delete ${pendingDelete.name}?` : ''}
        description="This permanently removes the account and every record owned by it (tests, answers, progress, badges). This cannot be undone."
        confirmLabel="Delete account"
        isLoading={deleteUser.isPending}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => pendingDelete && deleteUser.mutate(pendingDelete.id)}
      />
    </div>
  );
}
