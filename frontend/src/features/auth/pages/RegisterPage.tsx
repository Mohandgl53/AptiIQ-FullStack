import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api } from '../../../services/api';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../../../shared/hooks/useToast';
import { getErrorMessage } from '../../../shared/utils/errors';
import { AppIcon } from '../../../shared/ui/AppIcon';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { AuthBackgroundLoader } from '../../../shared/ui/AuthBackgroundLoader';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Must contain at least one number')
    .regex(/[!@#$%^&*]/, 'Must contain at least one special character (!@#$%^&*)'),
  confirmPassword: z.string(),
  role: z.enum(['student', 'teacher']).refine((val) => val !== undefined, {
    message: 'Please select your role',
  }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type RegisterForm = z.infer<typeof registerSchema>;

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const setUser = useAuthStore((state) => state.setUser);
  const toast = useToast();
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher' | null>(null);
  const [showRoleError, setShowRoleError] = useState(false);
  // Set when the user arrives here from a Google sign-in attempt on the
  // login page that had no existing account.
  const googleAccountNotice = searchParams.get('notice') === 'no-google-account';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterForm) => {
    try {
      const user = await api.auth.register(data);
      setUser(user);
      toast.success('Registration successful!');
      if (user.role === 'teacher') navigate('/teacher/dashboard');
      else if (user.role === 'admin') navigate('/admin');
      else navigate('/dashboard');
    } catch (err) {
      const message = getErrorMessage(err, 'Registration failed. Please try again.');
      toast.error(message);
    }
  };

  const handleGoogleWithoutRole = () => {
    setShowRoleError(true);
    toast.error('Please select Student or Teacher first, then sign up with Google');
    document.getElementById('role-selection')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    // Defence in depth: the Google button is not rendered until a role is
    // selected, but never fall back to a default role here.
    if (!selectedRole) {
      handleGoogleWithoutRole();
      return;
    }
    try {
      if (!credentialResponse.credential) return;
      const user = await api.auth.googleLogin(
        credentialResponse.credential,
        selectedRole,
        'register',
      );
      setUser(user);
      toast.success('Signed in with Google!');
      if (user.role === 'teacher') navigate('/teacher/dashboard');
      else navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Google sign-in failed'));
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FAF8F4] px-4 py-8">
      <AuthBackgroundLoader />

      {/* Subtle animated ambient accents */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-20 top-16 h-64 w-64 rounded-full bg-amber-300/20 blur-3xl"
        animate={{ scale: [1, 1.15, 1], opacity: [0.35, 0.6, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-12 h-72 w-72 rounded-full bg-indigo-300/20 blur-3xl"
        animate={{ scale: [1.1, 1, 1.1], opacity: [0.3, 0.55, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
      />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="rounded-2xl border border-[#E5DDD0] bg-[#FFFDF9]/95 p-6 shadow-xl backdrop-blur-md sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors">
              <ArrowLeft size={14} />
              Back to home
            </Link>
            <Link to="/" aria-label="AptiIQ home">
              <img src="/logo.svg" alt="AptiIQ" className="h-10 w-auto sm:h-11" />
            </Link>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="mb-6"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-800">Get Started</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Create account</h1>
            <p className="mt-1 text-sm text-slate-600">Join AptiIQ to learn, practice, and track your growth.</p>
          </motion.div>

          {googleAccountNotice && (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
              <p className="font-semibold">No AptiIQ account found for that Google account.</p>
              <p className="mt-0.5 text-amber-800">
                Create your account below — select <span className="font-semibold">Student</span> or{' '}
                <span className="font-semibold">Teacher</span> first, then sign up with Google.
              </p>
            </div>
          )}

          {/* Step 1: Role Selection (applies to both Google & Email signup) */}
          <div className="mb-5" id="role-selection">
            <label className="mb-2 block text-sm font-medium text-slate-700">
              I am signing up as a <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { id: 'student' as const, icon: '🎓', title: 'Student', desc: 'Learn & compete' },
                { id: 'teacher' as const, icon: '👨‍🏫', title: 'Teacher', desc: 'Create & manage' },
              ].map((roleOption) => {
                const active = selectedRole === roleOption.id;
                return (
                  <button
                    key={roleOption.id}
                    type="button"
                    onClick={() => {
                      setSelectedRole(roleOption.id);
                      setShowRoleError(false);
                      setValue('role', roleOption.id, { shouldValidate: true });
                    }}
                    className={`relative rounded-xl border p-3.5 text-center transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600/30 shadow-xs'
                        : showRoleError
                          ? 'border-rose-400 bg-rose-50/60 ring-1 ring-rose-300/60 hover:border-rose-500 hover:bg-rose-50'
                          : 'border-[#E5DDD0] bg-white hover:border-amber-300 hover:bg-amber-50/40'
                    }`}
                  >
                    {active && (
                      <CheckCircle2 size={15} className="absolute right-2.5 top-2.5 text-indigo-600" />
                    )}
                    <div className="mb-1.5 text-2xl">
                      <AppIcon glyph={roleOption.icon} size={24} />
                    </div>
                    <p className="text-sm font-bold text-slate-900">{roleOption.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{roleOption.desc}</p>
                  </button>
                );
              })}
            </div>
            {showRoleError && !selectedRole && (
              <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
                Select Student or Teacher to continue with Google sign-up.
              </p>
            )}
            {!showRoleError && errors.role && (
              <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.role.message}</p>
            )}
          </div>

          {/* Prominent Google Sign-Up Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.4 }}
            whileHover={{ scale: 1.01 }}
            className="mb-5 rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 via-white to-amber-50/75 p-3.5 shadow-sm"
          >
            <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-indigo-800">
              {selectedRole
                ? `Fast & Recommended · Sign Up as ${selectedRole === 'teacher' ? 'Teacher' : 'Student'} with Google`
                : 'Fast & Recommended · Select Student or Teacher first'}
            </p>
            <div className="flex justify-center overflow-hidden rounded-lg">
              {selectedRole ? (
                <GoogleLogin
                  onSuccess={handleGoogleSuccess}
                  onError={() => toast.error('Google sign-in failed')}
                  text="signup_with"
                  shape="rectangular"
                  size="large"
                  theme="filled_blue"
                  width="360"
                />
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleWithoutRole}
                  aria-describedby="google-role-hint"
                  className="flex h-10 w-full max-w-[360px] items-center justify-center gap-2.5 rounded border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
                  </svg>
                  Sign up with Google
                </button>
              )}
            </div>
            {!selectedRole && (
              <p id="google-role-hint" className="mt-2 text-center text-[11px] text-slate-500">
                Choose Student or Teacher above to enable Google sign-up.
              </p>
            )}
          </motion.div>

          {/* Divider */}
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5DDD0]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider">
              <span className="bg-[#FFFDF9] px-3 font-semibold text-slate-400">Or with email</span>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

            <Input
              label="Full Name"
              placeholder="John Doe"
              error={errors.name?.message}
              {...register('name')}
            />

            <Input
              label="Email"
              type="email"
              placeholder="your@email.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              error={errors.password?.message}
              showPasswordToggle
              {...register('password')}
            />

            <Input
              label="Confirm Password"
              type="password"
              placeholder="••••••••"
              error={errors.confirmPassword?.message}
              showPasswordToggle
              {...register('confirmPassword')}
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
            >
              Create Account
            </Button>
          </form>

          <p className="mt-6 border-t border-[#EFE7DA] pt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-indigo-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};
