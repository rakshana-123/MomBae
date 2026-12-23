import React, { useEffect, useState } from 'react';
import { Bell, Lock, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { authApi, profileApi } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';

export const SettingsPage: React.FC = () => {
  const { profile, refreshProfile, logout } = useAuth();

  const [language, setLanguage] = useState('en');
  const [voiceStyle, setVoiceStyle] = useState('warm_gentle');
  const [voiceSpeed, setVoiceSpeed] = useState<'slow' | 'normal' | 'gentle_fast'>('normal');
  const [quietStart, setQuietStart] = useState('22:00');
  const [quietEnd, setQuietEnd] = useState('07:00');
  const [inAppNotifs, setInAppNotifs] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [prefMsg, setPrefMsg] = useState('');
  const [prefErr, setPrefErr] = useState('');
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setLanguage(profile.preferences.language);
    setVoiceStyle(profile.preferences.voice_style);
    setVoiceSpeed(profile.preferences.voice_speed);
    setQuietStart(profile.preferences.quiet_hours_start);
    setQuietEnd(profile.preferences.quiet_hours_end);
    setInAppNotifs(profile.preferences.in_app_notifications);
  }, [profile]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefMsg('');
    setPrefErr('');
    try {
      await profileApi.updatePreferences({
        language,
        voice_style: voiceStyle,
        voice_speed: voiceSpeed,
        quiet_hours_start: quietStart,
        quiet_hours_end: quietEnd,
        in_app_notifications: inAppNotifs,
      });
      await refreshProfile();
      setPrefMsg('Preferences updated successfully.');
    } catch (err) {
      setPrefErr(err instanceof Error ? err.message : 'Failed to update settings.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    setPassErr('');
    if (newPassword.length < 8) {
      setPassErr('New password must be at least 8 characters long.');
      return;
    }
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setPassMsg('Password changed successfully.');
    } catch (err) {
      setPassErr(err instanceof Error ? err.message : 'Could not change password.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await profileApi.deleteAccount();
      await logout();
    } catch (err) {
      setPrefErr(err instanceof Error ? err.message : 'Could not delete account.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-deep-sage sm:text-3xl">Settings</h1>
        <p className="text-sm text-deep-sage/75">
          Configure language, Baby Voice preferences, quiet hours, and account security.
        </p>
      </div>

      {/* Preferences */}
      <Card padding="lg">
        <form onSubmit={handleSavePreferences} className="space-y-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
            <Bell className="h-4 w-4" />
            <span>Language, Baby Voice & Quiet Hours</span>
          </div>

          {prefMsg && <AlertBanner type="success" message={prefMsg} />}
          {prefErr && <AlertBanner type="error" message={prefErr} />}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-deep-sage">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-deep-sage">Baby Voice Style</label>
              <select
                value={voiceStyle}
                onChange={(e) => setVoiceStyle(e.target.value)}
                className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage"
              >
                <option value="warm_gentle">Warm & Gentle</option>
                <option value="playful_sweet">Playful & Sweet</option>
                <option value="calm_soothing">Calm & Soothing</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-deep-sage">Speaking Speed</label>
              <select
                value={voiceSpeed}
                onChange={(e) =>
                  setVoiceSpeed(e.target.value as 'slow' | 'normal' | 'gentle_fast')
                }
                className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage"
              >
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="gentle_fast">Slightly Brisk</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Quiet Hours Start"
              type="time"
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
            />
            <Input
              label="Quiet Hours End"
              type="time"
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-deep-sage">
            <input
              type="checkbox"
              checked={inAppNotifs}
              onChange={(e) => setInAppNotifs(e.target.checked)}
              className="h-4 w-4 rounded border-deep-sage/30 text-deep-sage"
            />
            <span>Enable in-app companion reminders</span>
          </label>

          <div className="flex justify-end">
            <Button type="submit">Save Preferences</Button>
          </div>
        </form>
      </Card>

      {/* Security */}
      <Card padding="lg">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
            <Lock className="h-4 w-4" />
            <span>Change Password</span>
          </div>

          {passMsg && <AlertBanner type="success" message={passMsg} />}
          {passErr && <AlertBanner type="error" message={passErr} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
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
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="soft">
              Update Password
            </Button>
          </div>
        </form>
      </Card>

      {/* Privacy & Account Deletion */}
      <Card padding="lg" className="border-red-200/70">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
            <ShieldAlert className="h-4 w-4" />
            <span>Privacy & Account Deletion</span>
          </div>
          <p className="text-sm text-deep-sage/75">
            Your medical and personal data belongs to you. Deleting your account permanently removes your profile, pregnancy timeline, and preferences.
          </p>
          {!confirmDelete ? (
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              Delete My Account
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
                Confirm Permanent Deletion
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
