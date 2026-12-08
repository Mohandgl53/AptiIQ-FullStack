import { AppIcon } from '../../../shared/ui/AppIcon';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '../../../services/api';
import { Card } from '../../../shared/ui/Card';
import { Button } from '../../../shared/ui/Button';
import { Input } from '../../../shared/ui/Input';
import { AuthBackgroundLoader } from '../../../shared/ui/AuthBackgroundLoader';
import { getErrorMessage } from '../../../shared/utils/errors';

export const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [tokenEmail, setTokenEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) { setTokenValid(false); return; }
    api.passwordReset.validateToken(token)
      .then(res => { setTokenValid(true); setTokenEmail(res.email); })
      .catch(() => setTokenValid(false));
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await api.passwordReset.resetPassword(token, newPassword);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to reset password. The link may have expired.'));
    } finally {
      setLoading(false);
    }
  };

  if (tokenValid === null) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      <AuthBackgroundLoader />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <Card>
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">{<AppIcon glyph="🔐" />}</div>
            <h1 className="text-2xl font-bold text-primary mb-2">Reset Password</h1>
          </div>

          {!tokenValid ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-700 font-medium">{<AppIcon glyph="❌" />} Invalid or expired link</p>
                <p className="text-red-600 text-sm mt-1">This reset link is no longer valid.</p>
              </div>
              <Link to="/forgot-password" className="block text-secondary hover:underline text-sm">
                Request a new reset link
              </Link>
            </div>
          ) : success ? (
            <div className="text-center space-y-4">
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-green-700 font-medium">{<AppIcon glyph="✅" />} Password reset successfully!</p>
                <p className="text-green-600 text-sm mt-1">Redirecting to login...</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {tokenEmail && (
                <p className="text-sm text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                  Resetting password for <span className="font-medium">{tokenEmail}</span>
                </p>
              )}
              <Input
                label="New Password"
                type="password"
                placeholder="Min 8 chars, uppercase, number, special"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                showPasswordToggle
                required
              />
              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                showPasswordToggle
                required
              />
              {error && (
                <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              <p className="text-xs text-gray-500">
                Password must be 8+ characters with uppercase, lowercase, number, and special character.
              </p>
              <Button type="submit" variant="primary" className="w-full" isLoading={loading}>
                Reset Password
              </Button>
            </form>
          )}
        </Card>
      </motion.div>
    </div>
  );
};

export default ResetPasswordPage;
