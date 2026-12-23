import React, { useEffect, useState } from 'react';
import { Calendar, Heart, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';

export const ProfilePage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [lmpDate, setLmpDate] = useState('');
  const [eddDate, setEddDate] = useState('');
  const [babyNickname, setBabyNickname] = useState('');
  const [healthcareProvider, setHealthcareProvider] = useState('');
  const [dietaryPreference, setDietaryPreference] = useState<
    'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian'
  >('vegetarian');
  const [allergiesText, setAllergiesText] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name);
    setPhone(profile.phone || '');
    setLmpDate(profile.pregnancy_profile?.last_menstrual_period || '');
    setEddDate(profile.pregnancy_profile?.estimated_due_date || '');
    setBabyNickname(profile.pregnancy_profile?.baby_nickname || '');
    setHealthcareProvider(profile.pregnancy_profile?.healthcare_provider || '');
    setDietaryPreference(profile.preferences.dietary_preference);
    setAllergiesText(profile.preferences.food_allergies.join(', '));
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    if (!lmpDate && !eddDate) {
      setErrorMsg('Please provide either your Last Menstrual Period or Estimated Due Date.');
      return;
    }

    setSaving(true);
    try {
      await profileApi.updateUserProfile({
        full_name: fullName.trim(),
        phone: phone.trim(),
      });

      await profileApi.upsertPregnancy({
        last_menstrual_period: lmpDate || null,
        estimated_due_date: eddDate || null,
        baby_nickname: babyNickname.trim() || null,
        healthcare_provider: healthcareProvider.trim() || null,
      });

      await profileApi.updatePreferences({
        dietary_preference: dietaryPreference,
        food_allergies: allergiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });

      await refreshProfile();
      setStatusMsg('Your profile and pregnancy details have been updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const timeline = profile?.pregnancy_profile?.timeline;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-deep-sage sm:text-3xl">My Profile</h1>
        <p className="text-sm text-deep-sage/75">
          Manage your personal information, pregnancy dates, and dietary preferences.
        </p>
      </div>

      {timeline && (
        <Card className="bg-gradient-to-r from-warm-cream/80 to-soft-sage/60 border-warm-rose/30">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-deep-sage shadow-xs">
                <Heart className="h-6 w-6 fill-warm-rose text-deep-sage" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-deep-sage/70">
                  Current Journey
                </p>
                <p className="text-lg font-semibold text-deep-sage">
                  Week {timeline.current_week} (+{timeline.current_day_in_week}d) • Trimester{' '}
                  {timeline.trimester}
                </p>
              </div>
            </div>
            <div className="flex gap-6 text-sm">
              <div>
                <p className="text-xs text-deep-sage/70">Estimated Due Date</p>
                <p className="font-semibold text-deep-sage">{timeline.estimated_due_date}</p>
              </div>
              <div>
                <p className="text-xs text-deep-sage/70">Days Remaining</p>
                <p className="font-semibold text-deep-sage">{timeline.days_remaining} days</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-6">
          {statusMsg && <AlertBanner type="success" message={statusMsg} />}
          {errorMsg && <AlertBanner type="error" message={errorMsg} />}

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
              <User className="h-4 w-4" />
              <span>Personal Details</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <Input
                label="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-deep-sage/10 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
              <Calendar className="h-4 w-4" />
              <span>Pregnancy Information</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Last Menstrual Period (LMP)"
                type="date"
                value={lmpDate}
                onChange={(e) => setLmpDate(e.target.value)}
              />
              <Input
                label="Estimated Due Date (EDD)"
                type="date"
                value={eddDate}
                onChange={(e) => setEddDate(e.target.value)}
              />
              <Input
                label="Baby Nickname"
                value={babyNickname}
                onChange={(e) => setBabyNickname(e.target.value)}
                placeholder="e.g., Little Peanut"
              />
              <Input
                label="Healthcare Provider / Clinic (Optional)"
                value={healthcareProvider}
                onChange={(e) => setHealthcareProvider(e.target.value)}
                placeholder="Dr. / Maternity Clinic"
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-deep-sage/10 pt-5">
            <h2 className="text-sm font-semibold text-deep-sage">Dietary & Allergy Preferences</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-deep-sage">
                  Dietary Preference
                </label>
                <select
                  value={dietaryPreference}
                  onChange={(e) =>
                    setDietaryPreference(
                      e.target.value as 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian'
                    )
                  }
                  className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage focus:border-deep-sage/50 focus:outline-none focus:ring-2 focus:ring-soft-sage"
                >
                  <option value="vegetarian">Vegetarian</option>
                  <option value="non_vegetarian">Non-Vegetarian</option>
                  <option value="eggetarian">Eggetarian</option>
                  <option value="vegan">Vegan</option>
                </select>
              </div>
              <Input
                label="Food Allergies (comma-separated)"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
                placeholder="e.g., peanuts, dairy"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" isLoading={saving}>
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};
