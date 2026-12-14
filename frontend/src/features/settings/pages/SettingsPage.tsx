import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Bell, Camera, Database, Download, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../../../services/api';
import { QUERY_KEYS } from '../../../shared/constants';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { AvatarImage } from '../../../shared/ui/AvatarImage';
import { DeleteAccountSection } from '../../profile/components/DeleteAccountSection';
import { useToast } from '../../../shared/hooks/useToast';
import { useAuthStore } from '../../auth/store/authStore';
import { getErrorMessage } from '../../../shared/utils/errors';
import type { NotificationPreferences, Profile } from '../../../shared/types';

interface ProfileForm {
  name: string;
  college: string;
  linkedinUrl: string;
  timezone: string;
}

interface PasswordForm {
  currentPassword?: string;
  newPassword: string;
  confirmPassword: string;
}

const FALLBACK_TIMEZONES = [
  'UTC', 'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo',
  'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago',
  'America/Los_Angeles', 'Australia/Sydney',
];

const TIMEZONES: string[] = (() => {
  try {
    const values = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone');
    return values && values.length ? values : FALLBACK_TIMEZONES;
  } catch {
    return FALLBACK_TIMEZONES;
  }
})();

const normalizePreferences = (value?: Partial<NotificationPreferences> | null): NotificationPreferences => ({
  testActivity: value?.testActivity !== false,
  classUpdates: value?.classUpdates !== false,
  achievements: value?.achievements !== false,
  general: value?.general !== false,
});

const PREFERENCE_OPTIONS: Array<{
  key: keyof NotificationPreferences;
  label: string;
  description: string;
}> = [
  {
    key: 'testActivity',
    label: 'Test activity',
    description: 'When you complete a test, a teacher grades your submission, or a student submits work to your class.',
  },
  {
    key: 'classUpdates',
    label: 'Class updates',
    description: 'New class tests, study materials, and class join events.',
  },
  {
    key: 'achievements',
    label: 'Achievements',
    description: 'Badges you earn and streak milestones.',
  },
  {
    key: 'general',
    label: 'General updates',
    description: 'Other general AptiIQ announcements.',
  },
];

const cardClass = 'rounded-xl border border-[#E8DFCF] bg-[#FFFEFA] p-4 shadow-sm sm:p-6';
const headingClass = 'flex items-center gap-2 text-lg font-bold text-slate-900';

const SettingsPage = () => {
  const queryClient = useQueryClient();
  const toast = useToast();
  const setUser = useAuthStore((s) => s.setUser);
  const currentUser = useAuthStore((s) => s.user);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: profile, isLoading, isError, refetch } = useQuery({
    queryKey: [QUERY_KEYS.PROFILE],
    queryFn: api.profile.get,
  });

  const { register, handleSubmit, formState: { errors } } = useForm<ProfileForm>({
    values: {
      name: profile?.name || '',
      college: profile?.college || '',
      linkedinUrl: profile?.linkedinUrl || '',
      timezone: profile?.timezone || 'UTC',
    },
  });

  const {
    register: regPwd,
    handleSubmit: handlePwd,
    reset: resetPwd,
    watch,
    formState: { errors: pwdErrors },
  } = useForm<PasswordForm>();

  const updateMutation = useMutation({
    mutationFn: (d: ProfileForm) => api.profile.update({
      name: d.name,
      college: d.college,
      linkedinUrl: d.linkedinUrl,
      timezone: d.timezone,
    }),
    onSuccess: (u) => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
      if (currentUser) setUser({ ...currentUser, name: u.name, college: u.college });
      toast.success('Profile settings saved!');
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not save your settings')),
  });

  const passwordMutation = useMutation({
    mutationFn: (d: PasswordForm) => api.profile.changePassword(d.currentPassword, d.newPassword),
    onSuccess: () => {
      toast.success(profile?.hasPassword ? 'Password changed!' : 'Password added. You can now sign in with email and password.');
      resetPwd();
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
    },
    onError: (e) => toast.error(getErrorMessage(e, 'Could not update your password')),
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }
    try {
      setUploadingImage(true);
      const uploadResult = await api.upload.profileImage(file);
      if (currentUser) setUser({ ...currentUser, profilePicture: uploadResult.fileUrl });
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.PROFILE] });
      toast.success('Profile picture updated!');
    } catch {
      toast.error('Could not update your profile picture');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleTogglePreference = async (key: keyof NotificationPreferences) => {
    if (!profile) return;
    const previous = normalizePreferences(profile.notificationPreferences);
    const next = { ...previous, [key]: !previous[key] };
    queryClient.setQueryData<Profile>([QUERY_KEYS.PROFILE], (old) =>
      old ? { ...old, notificationPreferences: next } : old,
    );
    try {
      await api.profile.update({ notificationPreferences: next });
    } catch {
      queryClient.setQueryData<Profile>([QUERY_KEYS.PROFILE], (old) =>
        old ? { ...old, notificationPreferences: previous } : old,
      );
      toast.error('Could not save notification preference');
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const blob = await api.profile.exportData();
      const text = await blob.text();
      if (text.includes('"success":false')) throw new Error('export failed');
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'aptiq-my-data.json';
      link.click();
      URL.revokeObjectURL(url);
      toast.success('Your data export has downloaded');
    } catch {
      toast.error('Could not export your data');
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f5f0e8]" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
        <div className="mx-auto max-w-3xl space-y-4 px-3 py-5 sm:px-5 sm:py-8">
          {[...Array(3)].map((_, i) => <div key={i} className="h-40 rounded-xl bg-[#F8F1E5]/75 animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="min-h-screen bg-[#f5f0e8] flex items-center justify-center">
        <div className="text-center">
          <p className="font-mono text-gray-500 mb-3">could not load settings</p>
          <button type="button" onClick={() => void refetch()} className="font-mono text-xs text-amber-500 hover:underline">retry →</button>
        </div>
      </div>
    );
  }

  const preferences = normalizePreferences(profile.notificationPreferences);
  const joinedStr = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '';

  return (
    <div className="min-h-screen bg-[#f5f0e8]" style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 27px, #e8e0d0 27px, #e8e0d0 28px)' }}>
      <div className="mx-auto max-w-3xl space-y-4 px-3 py-5 sm:space-y-5 sm:px-5 sm:py-8">
        <header>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Settings</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your profile, security, notifications, and data — all in one place.
          </p>
        </header>

        {/* ── Profile ── */}
        <section aria-label="Profile settings" className={cardClass}>
          <h2 className={headingClass}><UserRound size={19} className="text-indigo-600" /> Profile</h2>
          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-amber-50 ring-2 ring-amber-200">
              <AvatarImage src={profile.profilePictureUrl} fallbackSize={56} />
            </div>
            <div>
              <Button type="button" variant="outline" size="sm" disabled={uploadingImage} onClick={() => fileInputRef.current?.click()}>
                <Camera size={15} /> {uploadingImage ? 'Uploading…' : 'Change photo'}
              </Button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              <p className="mt-1.5 text-xs text-slate-500">JPG or PNG, up to 5MB.</p>
            </div>
          </div>
          <form onSubmit={handleSubmit((d) => updateMutation.mutate(d))} className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input label="Full Name" error={errors.name?.message}
              {...register('name', { required: 'Required', minLength: { value: 2, message: 'Min 2 chars' } })} />
            <Input label="College / Institution" placeholder="e.g. IIT Bombay" {...register('college')} />
            <Input label="LinkedIn URL" placeholder="https://linkedin.com/in/..." {...register('linkedinUrl')} />
            <div>
              <label htmlFor="settings-timezone" className="mb-1 block text-sm font-medium text-primary">Timezone</label>
              <select
                id="settings-timezone"
                {...register('timezone')}
                className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-secondary"
              >
                {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
                {profile.timezone && !TIMEZONES.includes(profile.timezone) && (
                  <option value={profile.timezone}>{profile.timezone.replace(/_/g, ' ')}</option>
                )}
              </select>
              <p className="mt-1 text-xs text-slate-500">Used for streak days and activity dates.</p>
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" isLoading={updateMutation.isPending}>Save profile</Button>
            </div>
          </form>
        </section>

        {/* ── Security ── */}
        <section aria-label="Security settings" className={cardClass}>
          <h2 className={headingClass}><ShieldCheck size={19} className="text-indigo-600" /> Security</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Email</dt><dd className="font-medium text-slate-900 break-all text-right">{profile.email}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Sign-in method</dt><dd className="font-medium text-slate-900">{profile.hasPassword ? 'Email & password' : 'Google sign-in'}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Role</dt><dd className="font-medium capitalize text-slate-900">{profile.role.toLowerCase()}</dd></div>
            <div className="flex items-center justify-between gap-3"><dt className="text-slate-600">Member since</dt><dd className="font-medium text-slate-900">{joinedStr}</dd></div>
          </dl>
          <form
            onSubmit={handlePwd((d) => {
              if (d.newPassword !== d.confirmPassword) { toast.error("Passwords don't match"); return; }
              passwordMutation.mutate(d);
            })}
            className="mt-5 grid gap-4 sm:grid-cols-3"
          >
            {profile.hasPassword ? (
              <Input label="Current Password" type="password" showPasswordToggle autoComplete="current-password" error={pwdErrors.currentPassword?.message}
                {...regPwd('currentPassword', { required: 'Required' })} />
            ) : (
              <p className="rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-900 sm:col-span-3">
                Your account uses Google sign-in. Set a password here if you also want to sign in with your email address.
              </p>
            )}
            <Input label="New Password" type="password" showPasswordToggle autoComplete="new-password" error={pwdErrors.newPassword?.message}
              {...regPwd('newPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} />
            <Input label="Confirm Password" type="password" showPasswordToggle autoComplete="new-password" error={pwdErrors.confirmPassword?.message}
              {...regPwd('confirmPassword', { required: 'Required', validate: (v) => v === watch('newPassword') || 'No match' })} />
            <div className="sm:col-span-3">
              <Button type="submit" variant="primary" isLoading={passwordMutation.isPending}>
                {profile.hasPassword ? 'Update password' : 'Add password'}
              </Button>
            </div>
          </form>
        </section>

        {/* ── Notifications ── */}
        <section aria-label="Notification settings" className={cardClass}>
          <h2 className={headingClass}><Bell size={19} className="text-indigo-600" /> Notifications</h2>
          <p className="mt-1 text-sm text-slate-600">Choose which notifications AptiIQ sends you. Changes apply immediately.</p>
          <ul className="mt-4 divide-y divide-slate-100">
            {PREFERENCE_OPTIONS.map((option) => {
              const enabled = preferences[option.key];
              return (
                <li key={option.key} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{option.label}</p>
                    <p className="mt-0.5 text-sm text-slate-500">{option.description}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={option.label}
                    onClick={() => void handleTogglePreference(option.key)}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${enabled ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── Your data ── */}
        <section aria-label="Your data" className={cardClass}>
          <h2 className={headingClass}><Database size={19} className="text-indigo-600" /> Your data</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Download a copy of everything AptiIQ stores about you — your account details, tests and answers,
            lesson progress, badges, notifications, submissions, and classes — as a JSON file.
          </p>
          <Button type="button" variant="outline" className="mt-4" isLoading={exporting} onClick={() => void handleExportData()}>
            <Download size={16} /> Download my data
          </Button>
        </section>

        {/* ── Danger zone ── */}
        <DeleteAccountSection />
      </div>
    </div>
  );
};

export default SettingsPage;
