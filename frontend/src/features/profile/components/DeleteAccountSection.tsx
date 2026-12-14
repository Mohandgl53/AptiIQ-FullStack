import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { Modal } from '../../../shared/ui/Modal';
import { useToast } from '../../../shared/hooks/useToast';
import { useAuthStore } from '../../auth/store/authStore';
import { getErrorMessage } from '../../../shared/utils/errors';

/**
 * Danger-zone card + confirmation modal for permanently deleting the
 * signed-in user's own account. Shared by the Profile and Settings pages.
 * Deletion is a hard delete on the server (all rows cascaded).
 */
export const DeleteAccountSection = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const [showModal, setShowModal] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const { data: profile } = useQuery({ queryKey: [QUERY_KEYS.PROFILE], queryFn: api.profile.get });

  const closeModal = () => {
    setShowModal(false);
    setPassword('');
    setConfirmation('');
  };

  const deleteMutation = useMutation({
    mutationFn: () => api.profile.deleteAccount({
      password: profile?.hasPassword ? password : undefined,
      confirmation,
    }),
    onSuccess: () => {
      toast.success('Your account has been permanently deleted');
      closeModal();
      queryClient.clear();
      logout();
      navigate('/register', { replace: true });
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not delete your account')),
  });

  const canDelete = confirmation === 'DELETE' && (!profile?.hasPassword || password.length > 0);

  return (
    <>
      <section aria-label="Delete account" className="rounded-xl border border-red-200 bg-[#FFF9F7] p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-bold text-red-800">Delete account</h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-red-900/80">
          Permanently delete your AptiIQ account and all associated data — tests and answers, lesson progress,
          badges, streaks, notifications, and your profile picture. If you are a teacher, your classes, tests,
          materials, and student submissions are also removed. This action cannot be undone.
        </p>
        <Button type="button" variant="danger" className="mt-4" onClick={() => setShowModal(true)}>
          <Trash2 size={16} /> Delete my account
        </Button>
      </section>

      <Modal isOpen={showModal} onClose={closeModal} title="Delete your account?">
        <div className="space-y-4">
          <p className="text-sm leading-6 text-slate-600">
            This permanently deletes your account and <strong className="text-slate-900">all of your data</strong> from
            AptiIQ. There is no way to recover it afterwards.
          </p>
          {profile?.hasPassword ? (
            <Input
              label="Confirm your password"
              type="password"
              showPasswordToggle
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          ) : (
            <p className="rounded-lg bg-sky-50 px-3 py-2.5 text-sm text-sky-900">
              Your account uses Google sign-in, so no password is needed to confirm deletion.
            </p>
          )}
          <Input
            label="Type DELETE to confirm"
            placeholder="DELETE"
            autoComplete="off"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={!canDelete}
              isLoading={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
            >
              <Trash2 size={16} /> Delete permanently
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
