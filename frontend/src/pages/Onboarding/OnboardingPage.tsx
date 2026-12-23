import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Calendar, Utensils } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { profileApi } from '../../services/api';
import { Card } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';

export const OnboardingPage: React.FC = () => {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [dateMode, setDateMode] = useState<'lmp' | 'edd'>('lmp');
  const [lmpDate, setLmpDate] = useState('');
  const [eddDate, setEddDate] = useState('');
  const [babyNickname, setBabyNickname] = useState('');
  const [firstPregnancy, setFirstPregnancy] = useState<'yes' | 'no' | 'prefer_not_to_say'>('yes');
  const [dietaryPreference, setDietaryPreference] = useState<
    'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian'
  >('vegetarian');
  const [allergiesText, setAllergiesText] = useState('');
  const [language, setLanguage] = useState('en');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (dateMode === 'lmp' && !lmpDate) {
      setError('Please select your Last Menstrual Period (LMP) date.');
      return;
    }
    if (dateMode === 'edd' && !eddDate) {
      setError('Please select your Estimated Due Date.');
      return;
    }

    setLoading(true);
    try {
      await profileApi.upsertPregnancy({
        last_menstrual_period: dateMode === 'lmp' ? lmpDate : null,
        estimated_due_date: dateMode === 'edd' ? eddDate : null,
        baby_nickname: babyNickname.trim() || null,
        first_pregnancy: firstPregnancy,
      });

      const allergies = allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await profileApi.updatePreferences({
        dietary_preference: dietaryPreference,
        food_allergies: allergies,
        language,
      });

      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save onboarding details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF5EE] px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-soft-sage px-4 py-1.5 text-xs font-semibold text-deep-sage">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Welcome, {profile?.full_name || 'Mumma'}</span>
          </div>
          <h1 className="font-serif text-3xl font-semibold text-deep-sage">
            Personalize Your Pregnancy Companion
          </h1>
          <p className="text-sm text-deep-sage/75">
            Share a few details so MomBae can calculate your week, trimester, and personalized preferences.
          </p>
        </div>

        <Card padding="lg">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <AlertBanner type="error" message={error} />}

            {/* Pregnancy Date Anchor */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Calendar className="h-4 w-4" />
                <span>Pregnancy Timeline</span>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-xl bg-warm-cream/60 p-1">
                <button
                  type="button"
                  onClick={() => setDateMode('lmp')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    dateMode === 'lmp'
                      ? 'bg-white text-deep-sage shadow-xs'
                      : 'text-deep-sage/70 hover:text-deep-sage'
                  }`}
                >
                  I know my Last Period (LMP)
                </button>
                <button
                  type="button"
                  onClick={() => setDateMode('edd')}
                  className={`rounded-lg py-2 text-xs font-semibold transition ${
                    dateMode === 'edd'
                      ? 'bg-white text-deep-sage shadow-xs'
                      : 'text-deep-sage/70 hover:text-deep-sage'
                  }`}
                >
                  I know my Due Date
                </button>
              </div>

              {dateMode === 'lmp' ? (
                <Input
                  label="First Day of Last Menstrual Period (LMP)"
                  type="date"
                  value={lmpDate}
                  onChange={(e) => setLmpDate(e.target.value)}
                  required
                />
              ) : (
                <Input
                  label="Estimated Due Date (EDD)"
                  type="date"
                  value={eddDate}
                  onChange={(e) => setEddDate(e.target.value)}
                  required
                />
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Baby Nickname (Optional)"
                  type="text"
                  placeholder="e.g., Little Peanut, Laddoo"
                  value={babyNickname}
                  onChange={(e) => setBabyNickname(e.target.value)}
                />

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-deep-sage">
                    Is this your first pregnancy?
                  </label>
                  <select
                    value={firstPregnancy}
                    onChange={(e) =>
                      setFirstPregnancy(e.target.value as 'yes' | 'no' | 'prefer_not_to_say')
                    }
                    className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage focus:border-deep-sage/50 focus:outline-none focus:ring-2 focus:ring-soft-sage"
                  >
                    <option value="yes">Yes, my first</option>
                    <option value="no">No</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div className="space-y-3 border-t border-deep-sage/10 pt-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Utensils className="h-4 w-4" />
                <span>Dietary & Language Preferences</span>
              </div>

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

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-deep-sage">
                    Preferred Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage focus:border-deep-sage/50 focus:outline-none focus:ring-2 focus:ring-soft-sage"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                  </select>
                </div>
              </div>

              <Input
                label="Food Allergies (comma-separated, optional)"
                type="text"
                placeholder="e.g., peanuts, lactose, shellfish"
                value={allergiesText}
                onChange={(e) => setAllergiesText(e.target.value)}
              />
            </div>

            <Button type="submit" size="lg" className="w-full" isLoading={loading}>
              Save & Open My Companion
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
