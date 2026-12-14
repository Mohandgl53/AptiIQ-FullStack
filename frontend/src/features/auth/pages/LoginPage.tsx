import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { ArrowLeft } from 'lucide-react';
import { api } from '../../../services/api';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../../../shared/hooks/useToast';
import { getErrorMessage, getApiErrorCode } from '../../../shared/utils/errors';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { AuthBackgroundLoader } from '../../../shared/ui/AuthBackgroundLoader';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;

const redirectByRole = (role: string, navigate: ReturnType<typeof useNavigate>) => {
  if (role === 'admin') navigate('/admin');
  else if (role === 'teacher') navigate('/teacher/dashboard');
  else navigate('/dashboard');
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      const user = await api.auth.login(data);
      setUser(user);
      toast.success('Login successful!');
      redirectByRole(user.role, navigate);
    } catch (err) {
      const message = getErrorMessage(err, 'Login failed. Please check your credentials.');
      toast.error(message);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    try {
      if (!credentialResponse.credential) return;
      // Login intent: never auto-create an account from the sign-in page.
      const user = await api.auth.googleLogin(credentialResponse.credential, undefined, 'login');
      setUser(user);
      toast.success('Signed in with Google!');
      redirectByRole(user.role, navigate);
    } catch (err) {
      if (getApiErrorCode(err) === 'GOOGLE_ACCOUNT_NOT_FOUND') {
        toast.error('No AptiIQ account found for this Google account. Please create an account first.');
        navigate('/register?notice=no-google-account');
        return;
      }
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
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-800">Sign In</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Welcome back</h1>
            <p className="mt-1 text-sm text-slate-600">Continue your lessons, practice tests, and progress.</p>
          </motion.div>

          {/* Prominent Google Sign-In Spotlight */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.4 }}
            whileHover={{ scale: 1.01 }}
            className="mb-5 rounded-2xl border-2 border-indigo-200/80 bg-gradient-to-r from-indigo-50/75 via-white to-amber-50/75 p-3.5 shadow-sm"
          >
            <p className="mb-2.5 text-center text-[11px] font-bold uppercase tracking-wider text-indigo-800">
              Fast &amp; Recommended · One-Click Sign In
            </p>
            <div className="flex justify-center overflow-hidden rounded-lg">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error('Google sign-in failed')}
                text="signin_with"
                shape="rectangular"
                size="large"
                theme="filled_blue"
                width="360"
              />
            </div>
          </motion.div>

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
              label="Email"
              type="email"
              placeholder="your@email.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <div>
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                showPasswordToggle
                {...register('password')}
              />
              <div className="mt-1.5 flex justify-end">
                <Link to="/forgot-password" className="text-xs font-medium text-indigo-700 hover:underline">
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full"
              isLoading={isSubmitting}
            >
              Sign In
            </Button>
          </form>

          <p className="mt-6 border-t border-[#EFE7DA] pt-5 text-center text-sm text-slate-600">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-indigo-700 hover:underline">
              Create account
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
};
