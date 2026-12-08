import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../../../services/api';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { AuthBackgroundLoader } from '../../../shared/ui/AuthBackgroundLoader';
import { getErrorMessage } from '../../../shared/utils/errors';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.passwordReset.requestReset(email);
      setSent(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <AuthBackgroundLoader />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card>
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">{<AppIcon glyph="🔑" />}</div>
            <h1 className="text-2xl font-bold text-primary mb-2">Forgot Password?</h1>
            <p className="text-gray-600 text-sm">Enter your email and we'll send you a reset link</p>
          </div>

          {sent ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-green-700 font-medium">{<AppIcon glyph="✅" />} Reset link sent!</p>
                <p className="text-green-600 text-sm mt-1">
                  Check your email (or the backend console in dev mode) for the reset link.
                </p>
              </div>
              <Link to="/login" className="block text-secondary hover:underline text-sm">
                ← Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Email Address"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
              {error && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                Send Reset Link
              </Button>
              <p className="text-center text-sm text-gray-600">
                Remember your password?{' '}
                <Link to="/login" className="text-secondary hover:underline">Sign in</Link>
              </p>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  );
};

export default ForgotPasswordPage;
