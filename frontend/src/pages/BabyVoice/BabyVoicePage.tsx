import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  Clock,
  Heart,
  History,
  MessageCircleHeart,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { babyVoiceApi } from '../../services/api';
import type { BabyVoiceMessage, BabyVoiceOverview, ReminderSchedule } from '../../types/babyVoice';
import { BabyAvatar } from '../../components/common/BabyAvatar';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import {
  LOTTIE_VOICE_ID,
  generateBabyQuestionReply,
  getAvailableBabyVoices,
  getPreferredVoiceUri,
  getVoiceMuteState,
  getVoiceVolume,
  isChildlikeVoice,
  isTtsSupported,
  selectBabyVoice,
  setPreferredVoiceUri,
  setVoiceMuteState,
  setVoiceVolume,
  speakBabyDialogue,
  stopBabySpeech,
} from '../../utils/babyVoiceTts';

const INTERACTIVE_CONVERSATION_PROMPTS = [
  {
    id: 'hi',
    prompt: 'Hi sweetie!',
    title: 'Baby Says Hi!',
    mood: 'excited',
    reply: (week: number) =>
      `Mommyyy! Hiii Mommy! I'm so happy you're talking to me in week ${week}! I love hearing your voice!`,
  },
  {
    id: 'feeling',
    prompt: 'How are you feeling?',
    title: 'Cozy Inside',
    mood: 'happy',
    reply: (week: number) =>
      `Mommy, I feel so warm, safe, and cozy inside! Every day in week ${week} is a little adventure with you!`,
  },
  {
    id: 'hug',
    prompt: 'Send me a little hug',
    title: 'Tiny Belly Hug',
    mood: 'calm',
    reply: () =>
      'Mommy, here is the biggest, softest tiny hug from me... Put your hand on your belly and feel how much I love you!',
  },
  {
    id: 'water',
    prompt: 'Did I drink enough water?',
    title: 'Hydration Cheer',
    mood: 'happy',
    reply: () =>
      "Mommy, don't forget to drink some water! Let's take a nice, slow sip together right now!",
  },
  {
    id: 'night',
    prompt: 'Goodnight, little one',
    title: 'Bedtime Whisper',
    mood: 'calm',
    reply: () =>
      "Mommy, goodnight... Thank you for loving me all day long. Sweet dreams, I'm right here beside you!",
  },
];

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

export const BabyVoicePage: React.FC = () => {
  const [overview, setOverview] = useState<BabyVoiceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeMessage, setActiveMessage] = useState<BabyVoiceMessage | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);
  const [questionInput, setQuestionInput] = useState('');
  const [lastAskedQuestion, setLastAskedQuestion] = useState<string | null>(null);

  // Mute & Voice Settings
  const [isMuted, setIsMuted] = useState<boolean>(() => getVoiceMuteState());
  const [volume, setVolume] = useState<number>(() => getVoiceVolume());
  const [preferredVoiceUri, setPreferredVoiceUriState] = useState<string>(() =>
    getPreferredVoiceUri()
  );
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>(() =>
    getAvailableBabyVoices()
  );
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);

  // Add reminder form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCategory, setNewCategory] = useState('hydration');
  const [newLabel, setNewLabel] = useState('');
  const [newTime, setNewTime] = useState('16:00');
  const [newFrequency, setNewFrequency] = useState('daily');
  const [savingReminder, setSavingReminder] = useState(false);

  const ttsSupported = isTtsSupported();

  useEffect(() => {
    if (!ttsSupported) return;
    const refreshVoices = () => {
      setAvailableVoices(getAvailableBabyVoices());
    };
    refreshVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refreshVoices);
    };
  }, [ttsSupported]);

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
      stopBabySpeech();
    };
  }, [loadOverview]);

  const stopSpeaking = useCallback(() => {
    stopBabySpeech();
    setIsSpeaking(false);
    setMouthOpen(0);
  }, []);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    setVoiceMuteState(next);
    if (next && isSpeaking) {
      stopSpeaking();
    }
  };

  const handleVoiceChange = (uri: string) => {
    setPreferredVoiceUriState(uri);
    setPreferredVoiceUri(uri);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setVoiceVolume(val);
  };

  const speakCustomDialogue = useCallback(
    (msg: BabyVoiceMessage, logHistory = true) => {
      setActiveMessage(msg);
      speakBabyDialogue({
        text: msg.personalized_text,
        mood: msg.voice_mood,
        speed: overview?.voice_speed || 'normal',
        style: overview?.voice_style || 'warm_gentle',
        preferredVoiceUri,
        muted: isMuted,
        volume,
        onStart: () => setIsSpeaking(true),
        onMouthChange: (open) => setMouthOpen(open),
        onEnd: () => {
          setIsSpeaking(false);
          setMouthOpen(0);
        },
      });

      if (logHistory && msg.id > 0) {
        babyVoiceApi
          .logPlay({
            message_id: msg.id,
            category: msg.category,
            status: 'played',
          })
          .then((item) => {
            setOverview((prev) =>
              prev
                ? {
                    ...prev,
                    history: [item, ...prev.history.filter((h) => h.id !== item.id)].slice(0, 15),
                  }
                : prev
            );
          })
          .catch(() => {
            // Non-blocking history log
          });
      }
    },
    [isMuted, overview?.voice_speed, overview?.voice_style, preferredVoiceUri, volume]
  );

  const speakMessage = useCallback(
    async (msg: BabyVoiceMessage) => {
      setLastAskedQuestion(null);
      speakCustomDialogue(msg, true);
    },
    [speakCustomDialogue]
  );

  const handleInteractivePrompt = (item: (typeof INTERACTIVE_CONVERSATION_PROMPTS)[number]) => {
    const week = overview?.current_week || 12;
    setLastAskedQuestion(item.prompt);
    const replyMsg: BabyVoiceMessage = {
      id: -1,
      category: 'encouragement',
      title: item.title,
      message_text: item.reply(week),
      personalized_text: item.reply(week),
      voice_mood: item.mood,
    };
    speakCustomDialogue(replyMsg, false);
  };

  const handleAskBabyQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed) return;
    const week = overview?.current_week || 12;
    const reply = generateBabyQuestionReply(trimmed, week, overview?.baby_nickname || 'Little One');
    setLastAskedQuestion(trimmed);
    setQuestionInput('');
    const replyMsg: BabyVoiceMessage = {
      id: -3,
      category: 'encouragement',
      title: reply.title,
      message_text: reply.text,
      personalized_text: reply.text,
      voice_mood: reply.mood,
    };
    speakCustomDialogue(replyMsg, false);
  };

  const handleSpeakReminder = (rem: ReminderSchedule) => {
    setLastAskedQuestion(null);
    const reminderText = `Mommy, gentle reminder for ${rem.label}! Let's take care of ourselves together.`;
    const remMsg: BabyVoiceMessage = {
      id: -2,
      category: rem.category,
      title: rem.label,
      message_text: reminderText,
      personalized_text: reminderText,
      voice_mood: 'happy',
    };
    speakCustomDialogue(remMsg, false);
  };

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
  const usingLottieAudio = !preferredVoiceUri || preferredVoiceUri === LOTTIE_VOICE_ID;
  const activeVoiceObj = usingLottieAudio ? null : selectBabyVoice(preferredVoiceUri);
  const activeVoiceLabel = usingLottieAudio
    ? 'Lottie (ElevenLabs Baby Voice)'
    : activeVoiceObj
      ? activeVoiceObj.name
      : overview.voice_style.replace('_', ' ');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Baby Voice
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Affectionate, gentle reminders spoken from {overview.baby_nickname} directly to Mommy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            className="inline-flex items-center gap-1.5 rounded-xl border border-deep-sage/15 bg-white px-3 py-2 text-xs font-medium text-deep-sage hover:bg-soft-sage/40 transition"
          >
            {isMuted ? <VolumeX className="h-4 w-4 text-warm-rose" /> : <Volume2 className="h-4 w-4 text-deep-sage" />}
            <span>{isMuted ? 'Muted' : 'Sound On'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVoiceSettings((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-deep-sage/15 bg-white px-3 py-2 text-xs font-medium text-deep-sage hover:bg-soft-sage/40 transition"
          >
            <Sliders className="h-4 w-4 text-deep-sage" />
            <span>Voice Settings</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-medium text-deep-sage/80 bg-white px-3.5 py-2 rounded-xl border border-deep-sage/10">
            <Moon className="h-4 w-4 text-baby-blue" />
            <span>
              Quiet: {overview.quiet_hours_start} – {overview.quiet_hours_end}
              {overview.is_quiet_hours ? ' (Active)' : ''}
            </span>
          </div>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      {!ttsSupported && (
        <AlertBanner
          type="info"
          message="Audio playback is unavailable in this browser. Text fallback is active—you can read every Baby Voice message with the animated avatar."
        />
      )}

      {ttsSupported && isMuted && (
        <AlertBanner
          type="info"
          message="Baby Voice audio is currently muted. Unmute anytime to hear your baby's voice—text fallback remains active."
        />
      )}

      {showVoiceSettings && (
        <Card padding="md" className="bg-warm-cream/40 border-warm-rose/30 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-base font-semibold text-deep-sage">
              Baby Voice Settings
            </h2>
            <Link to="/settings" className="text-xs font-semibold text-deep-sage hover:underline">
              Speed & Quiet Hours in Settings →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-deep-sage mb-1">
                Childlike / Gentle Voice
              </label>
              <select
                value={preferredVoiceUri}
                onChange={(e) => handleVoiceChange(e.target.value)}
                className="w-full rounded-xl border border-deep-sage/15 bg-white px-3 py-2 text-sm text-deep-sage"
              >
                <option value="">
                  Lottie – Young British Baby Voice (ElevenLabs Audio) ★ Default
                </option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang}){isChildlikeVoice(v) ? ' ★ Childlike' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-deep-sage mb-1">
                Voice Volume ({Math.round(volume * 100)}%)
              </label>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-full accent-deep-sage mt-2"
              />
            </div>
          </div>
        </Card>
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
            mouthOpen={mouthOpen}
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
                Mood: {currentMsg.voice_mood} • Voice: {activeVoiceLabel}
              </span>
            </div>

            <div className="rounded-2xl bg-white/95 p-5 border border-deep-sage/10 shadow-xs">
              {lastAskedQuestion && (
                <p className="text-xs font-medium text-deep-sage/60 mb-1.5">
                  Mommy asked: “{lastAskedQuestion}”
                </p>
              )}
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

            {/* Interactive Conversation */}
            <div className="pt-2 border-t border-deep-sage/10 space-y-3">
              <p className="text-xs font-semibold text-deep-sage/75 flex items-center gap-1.5">
                <MessageCircleHeart className="h-3.5 w-3.5 text-warm-rose" />
                <span>Talk or Ask {overview.baby_nickname} Anything</span>
              </p>

              <form onSubmit={handleAskBabyQuestion} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="Ask baby anything (e.g., How big are you? Did I drink enough water?)"
                  className="flex-1 rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2 text-sm text-deep-sage placeholder:text-deep-sage/45 focus:outline-none focus:ring-2 focus:ring-deep-sage/25"
                />
                <Button type="submit" size="sm" variant="primary" leftIcon={<Play className="h-3.5 w-3.5" />}>
                  Ask & Hear Reply
                </Button>
              </form>

              <div className="flex flex-wrap gap-2">
                {INTERACTIVE_CONVERSATION_PROMPTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleInteractivePrompt(item)}
                    className="rounded-full bg-soft-sage/50 hover:bg-soft-sage px-3 py-1.5 text-xs font-medium text-deep-sage transition"
                  >
                    “{item.prompt}”
                  </button>
                ))}
              </div>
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
                      onClick={() => handleSpeakReminder(rem)}
                      className="rounded-lg p-1.5 text-deep-sage/70 hover:bg-warm-cream hover:text-deep-sage transition"
                      title="Hear baby speak this reminder"
                      aria-label={`Hear reminder ${rem.label}`}
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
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
