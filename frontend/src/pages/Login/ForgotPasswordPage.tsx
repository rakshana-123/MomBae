import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { authApi } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setMessage(res.message);
      if (res.reset_token) {
        setResetToken(res.reset_token);
      }
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.resetPassword({ token: resetToken.trim(), new_password: newPassword });
      setMessage(res.message);
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF5EE] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-warm-rose/40 text-deep-sage">
            <Heart className="h-7 w-7 fill-warm-rose text-deep-sage" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-deep-sage">Reset Your Password</h1>
        </div>

        <Card padding="lg">
          {error && <div className="mb-4"><AlertBanner type="error" message={error} /></div>}
          {message && <div className="mb-4"><AlertBanner type="info" message={message} /></div>}

          {step === 'request' && (
            <form onSubmit={handleRequest} className="space-y-4">
              <Input
                label="Registered Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Send Reset Instructions
              </Button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <Input
                label="Reset Token"
                type="text"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                helperText="In development mode, the reset token is pre-filled for testing."
                required
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
              <Button type="submit" className="w-full" isLoading={loading}>
                Update Password
              </Button>
            </form>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4">
              <Link to="/login">
                <Button className="w-full">Return to Sign In</Button>
              </Link>
            </div>
          )}

          <p className="mt-5 text-center text-sm text-deep-sage/75">
            <Link to="/login" className="font-medium text-deep-sage hover:underline">
              Back to Sign In
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};
