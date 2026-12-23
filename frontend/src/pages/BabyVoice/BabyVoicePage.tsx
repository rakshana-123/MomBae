import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Clock,
  Heart,
  History,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { babyVoiceApi } from '../../services/api';
import type { BabyVoiceMessage, BabyVoiceOverview, ReminderSchedule } from '../../types/babyVoice';
import { BabyAvatar } from '../../components/common/BabyAvatar';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const CATEGORY_OPTIONS = [
  { id: 'all', label: 'All Moments' },
  { id: 'morning_greeting', label: 'Morning' },
  { id: 'hydration', label: 'Hydration' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'movement_check', label: 'Movement' },
  { id: 'rest_relaxation', label: 'Rest' },
  { id: 'bedtime', label: 'Bedtime' },
  { id: 'encouragement', label: 'Encouragement' },
];

const CATEGORY_LABELS: Record<string, string> = {
  morning_greeting: 'Morning Greeting',
  hydration: 'Hydration',
  nutrition: 'Nutrition & Vitamins',
  movement_check: 'Movement Check-In',
  rest_relaxation: 'Rest & Breathing',
  bedtime: 'Bedtime Wind-Down',
  encouragement: 'Encouragement',
};

function getSpeechRate(speed: string, style: string): number {
  let base = 1.0;
  if (speed === 'slow') base = 0.85;
  else if (speed === 'fast') base = 1.12;
  if (style === 'gentle_lullaby') base = Math.min(base, 0.88);
  return base;
}

export const BabyVoicePage: React.FC = () => {
  const [overview, setOverview] = useState<BabyVoiceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeMessage, setActiveMessage] = useState<BabyVoiceMessage | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Add reminder form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState('hydration');
  const [newLabel, setNewLabel] = useState('');
  const [newTime, setNewTime] = useState('16:00');
  const [newFrequency, setNewFrequency] = useState('daily');
  const [savingReminder, setSavingReminder] = useState(false);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const loadOverview = useCallback(async () => {
    try {
      setError(null);
      const data = await babyVoiceApi.getOverview();
      setOverview(data);
      setActiveMessage((prev) => prev || data.featured_message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Baby Voice right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    return () => {
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [loadOverview, ttsSupported]);

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [ttsSupported]);

  const speakMessage = useCallback(
    async (msg: BabyVoiceMessage) => {
      setActiveMessage(msg);
      stopSpeaking();

      if (ttsSupported) {
        const utterance = new SpeechSynthesisUtterance(msg.personalized_text);
        utterance.rate = overview ? getSpeechRate(overview.voice_speed, overview.voice_style) : 0.95;
        utterance.pitch = msg.voice_mood === 'calm' ? 1.05 : 1.15;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        utteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } else {
        // Fallback visual pulse if browser TTS isn't available
        setIsSpeaking(true);
        setTimeout(() => setIsSpeaking(false), 3000);
      }

      try {
        const item = await babyVoiceApi.logPlay({
          message_id: msg.id,
          category: msg.category,
          status: 'played',
        });
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                history: [item, ...prev.history.filter((h) => h.id !== item.id)].slice(0, 15),
              }
            : prev
        );
      } catch {
        // Non-blocking history log
      }
    },
    [overview, stopSpeaking, ttsSupported]
  );

  const handleReminderAction = async (
    reminder: ReminderSchedule,
    action: 'complete' | 'snooze'
  ) => {
    try {
      setError(null);
      const updated = await babyVoiceApi.actOnReminder(reminder.id, {
        action,
        snooze_minutes: 30,
      });
      setOverview((prev) => {
        if (!prev) return prev;
        const reminders = prev.reminders.map((r) => (r.id === updated.id ? updated : r));
        return {
          ...prev,
          reminders,
          due_reminders: reminders.filter((r) => r.is_due_now),
        };
      });
      setStatusMessage(
        action === 'complete'
          ? `Marked "${reminder.label}" complete for today.`
          : `Snoozed "${reminder.label}" for 30 minutes.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update reminder.');
    }
  };

  const handleToggleReminder = async (reminder: ReminderSchedule) => {
    try {
      const updated = await babyVoiceApi.updateReminder(reminder.id, {
        is_enabled: !reminder.is_enabled,
      });
      setOverview((prev) => {
        if (!prev) return prev;
        const reminders = prev.reminders.map((r) => (r.id === updated.id ? updated : r));
        return {
          ...prev,
          reminders,
          due_reminders: reminders.filter((r) => r.is_due_now),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not toggle reminder.');
    }
  };

  const handleDeleteReminder = async (id: number) => {
    try {
      await babyVoiceApi.deleteReminder(id);
      setOverview((prev) => {
        if (!prev) return prev;
        const reminders = prev.reminders.filter((r) => r.id !== id);
        return {
          ...prev,
          reminders,
          due_reminders: reminders.filter((r) => r.is_due_now),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete reminder.');
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setSavingReminder(true);
    setError(null);
    try {
      const created = await babyVoiceApi.createReminder({
        category: newCategory,
        label: newLabel.trim(),
        scheduled_time: newTime,
        frequency: newFrequency,
        is_enabled: true,
      });
      setOverview((prev) => {
        if (!prev) return prev;
        const reminders = [...prev.reminders, created].sort((a, b) =>
          a.scheduled_time.localeCompare(b.scheduled_time)
        );
        return {
          ...prev,
          reminders,
          due_reminders: reminders.filter((r) => r.is_due_now),
        };
      });
      setNewLabel('');
      setShowAddForm(false);
      setStatusMessage(`Added reminder "${created.label}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create reminder.');
    } finally {
      setSavingReminder(false);
    }
  };

  const filteredMessages = useMemo(() => {
    if (!overview) return [];
    if (selectedCategory === 'all') return overview.messages;
    return overview.messages.filter((m) => m.category === selectedCategory);
  }, [overview, selectedCategory]);

  if (loading) {
    return <LoadingSpinner label="Waking up Baby Voice..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Baby Voice is currently unavailable.'} />;
  }

  const currentMsg = activeMessage || overview.featured_message;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Baby Voice
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Affectionate, gentle reminders spoken from {overview.baby_nickname} to keep you comforted and cared for.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-deep-sage/80 bg-white px-3.5 py-2 rounded-xl border border-deep-sage/10 self-start">
          <Moon className="h-4 w-4 text-baby-blue" />
          <span>
            Quiet Hours: {overview.quiet_hours_start} – {overview.quiet_hours_end}
            {overview.is_quiet_hours ? ' (Active)' : ''}
          </span>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      {!ttsSupported && (
        <AlertBanner
          type="info"
          message="Your browser does not support Text-to-Speech audio. You can still read every Baby Voice note and use the animated avatar."
        />
      )}

      {/* Due Reminders Banner */}
      {overview.due_reminders.length > 0 && (
        <Card className="bg-gradient-to-r from-warm-cream/90 to-warm-rose/25 border-warm-rose/40" padding="sm">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
              <Bell className="h-4 w-4 text-deep-sage" />
              <span>Gentle Check-Ins Due Now</span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {overview.due_reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white/90 px-3.5 py-2.5 border border-deep-sage/10"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-deep-sage truncate">{rem.label}</p>
                    <p className="text-xs text-deep-sage/65">
                      {CATEGORY_LABELS[rem.category] || rem.category} • {rem.scheduled_time}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() => handleReminderAction(rem, 'snooze')}
                      title="Snooze 30 minutes"
                    >
                      Snooze
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<Check className="h-3.5 w-3.5" />}
                      onClick={() => handleReminderAction(rem, 'complete')}
                    >
                      Done
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Hero: Animated Baby Avatar + Active Speech Bubble */}
      <Card className="bg-gradient-to-br from-white via-warm-cream/35 to-soft-sage/30 border-warm-rose/30">
        <div className="grid gap-6 md:grid-cols-[220px_1fr] items-center">
          <BabyAvatar
            isSpeaking={isSpeaking}
            mood={currentMsg.voice_mood}
            babyNickname={overview.baby_nickname}
            week={overview.current_week}
          />

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-warm-rose/35 px-3 py-1 text-xs font-semibold text-deep-sage">
                <Sparkles className="h-3.5 w-3.5" />
                {CATEGORY_LABELS[currentMsg.category] || currentMsg.category}
              </span>
              <span className="text-xs text-deep-sage/65 capitalize">
                Mood: {currentMsg.voice_mood} • Voice: {overview.voice_style.replace('_', ' ')}
              </span>
            </div>

            <div className="rounded-2xl bg-white/95 p-5 border border-deep-sage/10 shadow-xs">
              <h2 className="font-serif text-lg font-semibold text-deep-sage mb-2">
                “{currentMsg.title}”
              </h2>
              <p className="text-base leading-relaxed text-deep-sage/90">
                {currentMsg.personalized_text}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isSpeaking ? (
                <Button
                  variant="secondary"
                  leftIcon={<Pause className="h-4 w-4" />}
                  onClick={stopSpeaking}
                >
                  Stop Voice
                </Button>
              ) : (
                <Button
                  variant="primary"
                  leftIcon={<Play className="h-4 w-4" />}
                  onClick={() => speakMessage(currentMsg)}
                >
                  Play Baby Voice
                </Button>
              )}

              <Button
                variant="soft"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => speakMessage(currentMsg)}
              >
                Replay
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Main Grid: Message Library + Reminder Scheduler */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Message Library */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-deep-sage flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-warm-rose" />
              <span>Voice Moments</span>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  selectedCategory === cat.id
                    ? 'bg-deep-sage text-white'
                    : 'bg-white text-deep-sage/80 border border-deep-sage/15 hover:bg-soft-sage/50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3">
            {filteredMessages.map((msg) => {
              const isSelected = currentMsg.id === msg.id;
              return (
                <Card
                  key={msg.id}
                  padding="sm"
                  className={`transition ${
                    isSelected ? 'ring-2 ring-deep-sage/30 bg-warm-cream/25' : 'hover:border-deep-sage/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-deep-sage/70 uppercase tracking-wide">
                          {CATEGORY_LABELS[msg.category] || msg.category}
                        </span>
                      </div>
                      <h3 className="font-semibold text-deep-sage text-sm">{msg.title}</h3>
                      <p className="text-sm text-deep-sage/80 leading-relaxed">
                        {msg.personalized_text}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={isSelected && isSpeaking ? 'secondary' : 'soft'}
                      leftIcon={<Play className="h-3.5 w-3.5" />}
                      onClick={() => speakMessage(msg)}
                      className="shrink-0"
                    >
                      Listen
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Right: Reminder Scheduler & History */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2">
                <Clock className="h-5 w-5 text-baby-blue" />
                <span>Gentle Reminders</span>
              </h2>
              <Button
                size="sm"
                variant="soft"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => setShowAddForm((v) => !v)}
              >
                Add
              </Button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateReminder}
                className="mb-4 rounded-xl bg-warm-cream/50 p-3.5 border border-warm-rose/30 space-y-3"
              >
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Reminder Label
                  </label>
                  <input
                    type="text"
                    required
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="e.g. Evening Coconut Water"
                    className="w-full rounded-lg border border-deep-sage/20 bg-white px-3 py-1.5 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-deep-sage mb-1">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full rounded-lg border border-deep-sage/20 bg-white px-2.5 py-1.5 text-sm text-deep-sage"
                    >
                      {CATEGORY_OPTIONS.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-deep-sage mb-1">
                      Time
                    </label>
                    <input
                      type="time"
                      required
                      value={newTime}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full rounded-lg border border-deep-sage/20 bg-white px-2.5 py-1.5 text-sm text-deep-sage"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <select
                    value={newFrequency}
                    onChange={(e) => setNewFrequency(e.target.value)}
                    className="rounded-lg border border-deep-sage/20 bg-white px-2.5 py-1.5 text-xs text-deep-sage"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="twice_daily">Twice Daily</option>
                  </select>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowAddForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" isLoading={savingReminder}>
                      Save
                    </Button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {overview.reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-deep-sage/10 bg-soft-sage/20 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        rem.is_enabled ? 'text-deep-sage' : 'text-deep-sage/45 line-through'
                      }`}
                    >
                      {rem.label}
                    </p>
                    <p className="text-xs text-deep-sage/65">
                      {rem.scheduled_time} • {rem.frequency.replace('_', ' ')}
                      {rem.last_completed_at ? ' • Completed' : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleReminder(rem)}
                      className={`rounded-lg px-2 py-1 text-xs font-medium transition ${
                        rem.is_enabled
                          ? 'bg-deep-sage text-white'
                          : 'bg-deep-sage/10 text-deep-sage/60'
                      }`}
                    >
                      {rem.is_enabled ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReminder(rem.id)}
                      className="rounded-lg p-1.5 text-deep-sage/50 hover:bg-red-50 hover:text-red-600 transition"
                      aria-label={`Delete ${rem.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Playback History */}
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-3">
              <History className="h-5 w-5 text-warm-rose" />
              <span>Recent Moments</span>
            </h2>
            {overview.history.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                Press “Play Baby Voice” to hear your first affectionate message from {overview.baby_nickname}.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {overview.history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-warm-cream/40 px-3 py-2 border border-deep-sage/10 text-xs"
                  >
                    <div className="flex items-center justify-between text-deep-sage/65 mb-1">
                      <span className="font-medium capitalize flex items-center gap-1">
                        <Heart className="h-3 w-3 text-warm-rose fill-warm-rose" />
                        {CATEGORY_LABELS[item.category] || item.category}
                      </span>
                      <span>{new Date(item.played_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-deep-sage/85 line-clamp-2">{item.message_text}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
