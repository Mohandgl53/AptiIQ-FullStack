import { AppIcon } from '../../../shared/ui/AppIcon';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GoogleLogin } from '@react-oauth/google';
import { api } from '../../../services/api';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../../../shared/hooks/useToast';
import { getErrorMessage } from '../../../shared/utils/errors';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { Card } from '../../../shared/ui/Card';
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
  const setUser = useAuthStore((state) => state.setUser);
  const toast = useToast();
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher' | null>(null);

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

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    try {
      if (!credentialResponse.credential) return;
      const user = await api.auth.googleLogin(credentialResponse.credential);
      setUser(user);
      toast.success('Signed in with Google!');
      if (user.role === 'teacher') navigate('/teacher/dashboard');
      else navigate('/dashboard');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Google sign-in failed'));
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
        <AuthBackgroundLoader />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <Card>
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-primary mb-2">Create Account</h1>
              <p className="text-gray-600">Start your aptitude learning journey</p>
            </div>

            {/* Google Signup Button */}
            <div className="mb-6 flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => toast.error('Google sign-in failed')}
                text="signup_with"
                shape="rectangular"
                width="100%"
              />
            </div>

            {/* Divider */}
            <div className="relative mb-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">Or sign up with email</span>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  I am a <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedRole('student');
                      setValue('role', 'student');
                    }}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      selectedRole === 'student'
                        ? 'border-secondary bg-secondary/10 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-center">
                      <div className="text-4xl mb-2">{<AppIcon glyph="🎓" />}</div>
                      <p className="font-bold text-primary">Student</p>
                      <p className="text-xs text-gray-600 mt-1">Learn & compete</p>
                    </div>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSelectedRole('teacher');
                      setValue('role', 'teacher');
                    }}
                    className={`p-4 rounded-lg border-2 transition-all ${
                      selectedRole === 'teacher'
                        ? 'border-secondary bg-secondary/10 shadow-md'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-center">
                      <div className="text-4xl mb-2">{<AppIcon glyph="👨‍🏫" />}</div>
                      <p className="font-bold text-primary">Teacher</p>
                      <p className="text-xs text-gray-600 mt-1">Create & manage</p>
                    </div>
                  </motion.button>
                </div>
                {errors.role && (
                  <p className="text-red-500 text-sm mt-2">{errors.role.message}</p>
                )}
              </div>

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
                Sign Up
              </Button>
            </form>

            <p className="text-center mt-6 text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="text-secondary hover:underline">
                Sign in
              </Link>
            </p>
          </Card>
        </motion.div>
      </div>
    </>
  );
};
