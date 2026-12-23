import React, { useCallback, useEffect, useState } from 'react';
import {
  Apple,
  CheckCircle2,
  Droplets,
  Heart,
  Minus,
  Plus,
  Sparkles,
  Wind,
} from 'lucide-react';
import { careWellnessApi } from '../../services/api';
import type { CareWellnessOverview } from '../../types/wellness';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const MOODS = [
  { id: 'calm', label: 'Calm', emoji: '🌿' },
  { id: 'happy', label: 'Happy', emoji: '☀️' },
  { id: 'grateful', label: 'Grateful', emoji: '🤍' },
  { id: 'tired', label: 'Tired', emoji: '🌙' },
  { id: 'anxious', label: 'Anxious', emoji: '🫂' },
];

export const CareWellnessPage: React.FC = () => {
  const [overview, setOverview] = useState<CareWellnessOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'nutrition' | 'yoga' | 'mental'>('nutrition');

  // Daily check-in state
  const [mood, setMood] = useState('calm');
  const [energyLevel, setEnergyLevel] = useState(3);
  const [waterGlasses, setWaterGlasses] = useState(4);
  const [yogaCompleted, setYogaCompleted] = useState(false);
  const [breathingCompleted, setBreathingCompleted] = useState(false);
  const [reflectionNote, setReflectionNote] = useState('');

  // Guided breathing timer state
  const [breathingActiveId, setBreathingActiveId] = useState<string | null>(null);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await careWellnessApi.getOverview();
      setOverview(data);
      if (data.today_checkin) {
        setMood(data.today_checkin.mood);
        setEnergyLevel(data.today_checkin.energy_level);
        setWaterGlasses(data.today_checkin.water_glasses);
        setYogaCompleted(data.today_checkin.yoga_completed);
        setBreathingCompleted(data.today_checkin.breathing_completed);
        setReflectionNote(data.today_checkin.reflection_note || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Care & Wellness.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!breathingActiveId) return;
    const phases: Array<'Inhale' | 'Hold' | 'Exhale'> = ['Inhale', 'Hold', 'Exhale'];
    let idx = 0;
    setBreathPhase(phases[0]);
    const timer = setInterval(() => {
      idx = (idx + 1) % phases.length;
      setBreathPhase(phases[idx]);
    }, 4000);
    return () => clearInterval(timer);
  }, [breathingActiveId]);

  const handleSaveCheckin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      const updated = await careWellnessApi.upsertCheckin({
        mood,
        energy_level: energyLevel,
        water_glasses: waterGlasses,
        yoga_completed: yogaCompleted,
        breathing_completed: breathingCompleted,
        reflection_note: reflectionNote.trim() || null,
      });
      setOverview((prev) => (prev ? { ...prev, today_checkin: updated } : prev));
      setStatusMessage('Today’s wellness check-in saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save check-in.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Preparing your Care & Wellness space..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Care & Wellness unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Care &amp; Wellness
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Trimester {overview.trimester} (Week {overview.current_week}) • Tailored for your{' '}
            <span className="font-medium capitalize">
              {overview.dietary_preference.replace('_', ' ')}
            </span>{' '}
            diet.
          </p>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      {/* Daily Wellness Check-In Card */}
      <Card className="bg-gradient-to-br from-warm-cream/55 via-white to-soft-sage/40 border-warm-rose/30">
        <form onSubmit={handleSaveCheckin} className="space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2">
              <Heart className="h-5 w-5 text-warm-rose fill-warm-rose" />
              <span>Today’s Gentle Check-In</span>
            </h2>
            <Button type="submit" size="sm" isLoading={saving}>
              Save Check-In
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {/* Mood */}
            <div>
              <label className="block text-xs font-medium text-deep-sage mb-2">
                How are you feeling?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMood(m.id)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-medium border transition ${
                      mood === m.id
                        ? 'bg-deep-sage text-white border-deep-sage'
                        : 'bg-white text-deep-sage border-deep-sage/15 hover:bg-soft-sage/40'
                    }`}
                  >
                    {m.emoji} {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Water glasses */}
            <div>
              <label className="block text-xs font-medium text-deep-sage mb-2">
                Hydration (Glasses of Water)
              </label>
              <div className="flex items-center gap-3 rounded-xl bg-white border border-deep-sage/15 px-3 py-2">
                <Droplets className="h-4 w-4 text-baby-blue shrink-0" />
                <button
                  type="button"
                  onClick={() => setWaterGlasses((w) => Math.max(0, w - 1))}
                  className="rounded-lg p-1 hover:bg-soft-sage/40 text-deep-sage"
                  aria-label="Decrease water"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-deep-sage flex-1 text-center">
                  {waterGlasses} / 10 glasses
                </span>
                <button
                  type="button"
                  onClick={() => setWaterGlasses((w) => Math.min(20, w + 1))}
                  className="rounded-lg p-1 hover:bg-soft-sage/40 text-deep-sage"
                  aria-label="Increase water"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Activities & Energy */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-deep-sage">
                Mind &amp; Body Moments
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setYogaCompleted((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                    yogaCompleted
                      ? 'bg-soft-sage text-deep-sage border-deep-sage/30'
                      : 'bg-white text-deep-sage/75 border-deep-sage/15'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Prenatal Yoga
                </button>
                <button
                  type="button"
                  onClick={() => setBreathingCompleted((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                    breathingCompleted
                      ? 'bg-soft-sage text-deep-sage border-deep-sage/30'
                      : 'bg-white text-deep-sage/75 border-deep-sage/15'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Calm Breathing
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-[180px_1fr] items-center">
            <div>
              <label className="block text-xs font-medium text-deep-sage mb-1">
                Energy Level ({energyLevel}/5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full accent-deep-sage"
              />
            </div>
            <input
              type="text"
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="Optional note: How did your body feel today?"
              className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
            />
          </div>
        </form>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('nutrition')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeTab === 'nutrition'
              ? 'bg-deep-sage text-white shadow-sm'
              : 'bg-white text-deep-sage border border-deep-sage/15 hover:bg-soft-sage/50'
          }`}
        >
          <Apple className="h-4 w-4" />
          Nutrition &amp; Regional Foods
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('yoga')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeTab === 'yoga'
              ? 'bg-deep-sage text-white shadow-sm'
              : 'bg-white text-deep-sage border border-deep-sage/15 hover:bg-soft-sage/50'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          Prenatal Yoga (Trimester {overview.trimester})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mental')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            activeTab === 'mental'
              ? 'bg-deep-sage text-white shadow-sm'
              : 'bg-white text-deep-sage border border-deep-sage/15 hover:bg-soft-sage/50'
          }`}
        >
          <Wind className="h-4 w-4" />
          Mental Wellness &amp; Breathing
        </button>
      </div>

      {/* Tab Content: Nutrition */}
      {activeTab === 'nutrition' && (
        <div className="grid gap-4 md:grid-cols-2">
          {overview.nutrition_cards.map((card) => (
            <Card key={card.id} className="flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-deep-sage/60">
                      {card.region}
                    </span>
                    <h3 className="font-serif text-lg font-semibold text-deep-sage">
                      {card.title}
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {card.key_nutrients.map((n) => (
                    <span
                      key={n}
                      className="rounded-full bg-soft-sage/70 px-2.5 py-0.5 text-xs font-medium text-deep-sage"
                    >
                      {n}
                    </span>
                  ))}
                </div>

                <p className="text-sm text-deep-sage/85 leading-relaxed">{card.benefit}</p>
              </div>

              <div className="mt-4 rounded-xl bg-warm-cream/60 px-3.5 py-2.5 text-xs text-deep-sage/85 border border-warm-rose/25">
                <span className="font-semibold">Tip:</span> {card.tip}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab Content: Prenatal Yoga */}
      {activeTab === 'yoga' && (
        <div className="grid gap-4 md:grid-cols-2">
          {overview.yoga_poses.map((pose) => (
            <Card key={pose.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-serif text-lg font-semibold text-deep-sage">{pose.name}</h3>
                <span className="rounded-full bg-baby-blue/25 px-2.5 py-0.5 text-xs font-medium text-deep-sage shrink-0">
                  {pose.duration}
                </span>
              </div>
              <p className="text-sm text-deep-sage/85">{pose.benefit}</p>
              <ol className="list-decimal list-inside space-y-1 text-sm text-deep-sage/80">
                {pose.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="rounded-xl bg-warm-rose/20 px-3.5 py-2 text-xs text-deep-sage">
                <span className="font-semibold">Safety note:</span> {pose.caution}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Tab Content: Mental Wellness */}
      {activeTab === 'mental' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            {overview.breathing_exercises.map((ex) => {
              const isRunning = breathingActiveId === ex.id;
              return (
                <Card key={ex.id} className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-deep-sage">
                        {ex.title}
                      </h3>
                      <p className="text-xs font-medium text-deep-sage/65">{ex.pattern}</p>
                    </div>
                    <Button
                      size="sm"
                      variant={isRunning ? 'secondary' : 'primary'}
                      onClick={() => setBreathingActiveId(isRunning ? null : ex.id)}
                    >
                      {isRunning ? 'Stop' : 'Start Guided Breath'}
                    </Button>
                  </div>
                  <p className="text-sm text-deep-sage/85">{ex.description}</p>
                  {isRunning && (
                    <div className="rounded-2xl bg-soft-sage/50 p-4 text-center border border-deep-sage/15">
                      <p className="font-serif text-xl font-semibold text-deep-sage">
                        {breathPhase}...
                      </p>
                      <p className="text-xs text-deep-sage/70 mt-1">
                        Follow a slow, comfortable rhythm without straining.
                      </p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          <Card className="lg:col-span-5 bg-warm-cream/45 border-warm-rose/30 space-y-3">
            <h3 className="font-serif text-lg font-semibold text-deep-sage">
              Gentle Affirmations
            </h3>
            <div className="space-y-2.5">
              {overview.affirmations.map((text, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-white/90 px-4 py-3 text-sm text-deep-sage border border-deep-sage/10 italic"
                >
                  “{text}”
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
