export type BabyVoiceMood = 'happy' | 'calm' | 'excited' | 'loving' | string;

export const BABY_HOMEPAGE_GREETING =
  "Mommyyy! Hiii Mommy! I'm so happy you're here! Shall we spend some lovely time together?";

export const LOTTIE_AUDIO_SRC = '/audio/baby-voice-lottie.mp3';
export const LOTTIE_VOICE_ID = 'lottie-elevenlabs-mp3';

const MUTE_STORAGE_KEY = 'mombae_voice_muted';
const VOICE_URI_STORAGE_KEY = 'mombae_voice_uri';
const VOLUME_STORAGE_KEY = 'mombae_voice_volume';

const MALE_VOICE_KEYWORDS = [
  'david',
  'mark',
  'george',
  'daniel',
  'guy',
  'christopher',
  'eric',
  'ryan',
  'steffan',
  'roger',
  'andrew',
  'brian',
  'liam',
  'ravi',
  'prabhat',
  'hemant',
  'james',
  'richard',
  'thomas',
  'alex',
  'fred',
  'aaron',
  'arthur',
  'oliver',
  'male',
  ' man',
  'boy',
];

const CHILD_VOICE_KEYWORDS = ['ana', 'maisie', 'child', 'kid', 'girl', 'young', 'toddler'];

const SOFT_FEMALE_VOICE_KEYWORDS = [
  'jenny',
  'aria',
  'emma',
  'ava',
  'sonia',
  'libby',
  'natasha',
  'neerja',
  'samantha',
  'karen',
  'moira',
  'tessa',
  'zira',
  'hazel',
  'susan',
  'google uk english female',
  'google us english',
  'female',
];

let activeFallbackTimer: number | null = null;
let activeCadenceTimer: number | null = null;
let activeAudioEl: HTMLAudioElement | null = null;
let activeRafId: number | null = null;
let sharedAudioCtx: AudioContext | null = null;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && (typeof Audio !== 'undefined' || 'speechSynthesis' in window);
}

export function getVoiceMuteState(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
}

export function setVoiceMuteState(muted: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(MUTE_STORAGE_KEY, String(muted));
}

export function getPreferredVoiceUri(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(VOICE_URI_STORAGE_KEY) || '';
}

export function setPreferredVoiceUri(uri: string): void {
  if (typeof window === 'undefined') return;
  if (uri) {
    localStorage.setItem(VOICE_URI_STORAGE_KEY, uri);
  } else {
    localStorage.removeItem(VOICE_URI_STORAGE_KEY);
  }
}

export function getVoiceVolume(): number {
  if (typeof window === 'undefined') return 0.9;
  const raw = Number(localStorage.getItem(VOLUME_STORAGE_KEY));
  return Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0.9;
}

export function setVoiceVolume(volume: number): void {
  if (typeof window === 'undefined') return;
  const clamped = Math.max(0, Math.min(1, volume));
  localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
}

function isMaleVoice(voice: SpeechSynthesisVoice): boolean {
  const haystack = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  return MALE_VOICE_KEYWORDS.some((kw) => haystack.includes(kw));
}

export function isChildlikeVoice(voice: SpeechSynthesisVoice): boolean {
  const haystack = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  return CHILD_VOICE_KEYWORDS.some((kw) => haystack.includes(kw));
}

function scoreBabyVoice(voice: SpeechSynthesisVoice): number {
  if (isMaleVoice(voice)) return -100;
  const haystack = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  const isEnglish = voice.lang.toLowerCase().startsWith('en');

  let score = isEnglish ? 20 : 0;
  if (CHILD_VOICE_KEYWORDS.some((kw) => haystack.includes(kw))) score += 100;
  if (SOFT_FEMALE_VOICE_KEYWORDS.some((kw) => haystack.includes(kw))) score += 45;
  if (haystack.includes('natural') || haystack.includes('online')) score += 20;
  if (voice.localService) score += 5;
  return score;
}

export function getAvailableBabyVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  return voices
    .filter((v) => !isMaleVoice(v))
    .sort((a, b) => scoreBabyVoice(b) - scoreBabyVoice(a));
}

export function selectBabyVoice(preferredUri?: string): SpeechSynthesisVoice | null {
  const candidates = getAvailableBabyVoices();
  if (candidates.length === 0) return null;

  if (preferredUri) {
    const matched = candidates.find((v) => v.voiceURI === preferredUri);
    if (matched) return matched;
  }

  return candidates[0];
}

export function ensureMommyPrefix(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return 'Mommy, I love you!';
  if (/^mommy/i.test(trimmed)) return trimmed;
  return `Mommy, ${trimmed}`;
}

export function generateBabyQuestionReply(
  question: string,
  week: number,
  babyNickname = 'Little One'
): { text: string; mood: BabyVoiceMood; title: string } {
  const q = question.toLowerCase().trim();
  const nick = babyNickname.trim() || 'Little One';

  if (/\b(hi|hello|hey|morning|good morning|hii)\b/.test(q)) {
    return {
      title: 'Hiii Mommy!',
      mood: 'excited',
      text: `Mommyyy! Hiii Mommy! I'm so happy you're talking to me in week ${week}! Shall we spend some lovely time together?`,
    };
  }
  if (/\b(water|thirst|drink|hydrat)\b/.test(q)) {
    return {
      title: 'Water Time Together',
      mood: 'happy',
      text: "Mommy, don't forget to drink some water! Little slow sips keep my cozy home so fresh and happy!",
    };
  }
  if (/\b(eat|food|hungry|meal|vitamin|snack|fruit|nutrition)\b/.test(q)) {
    return {
      title: 'Yummy Time',
      mood: 'happy',
      text: `Mommy, yummy time! Every healthy bite and vitamin you take helps me grow big and strong in week ${week}!`,
    };
  }
  if (/\b(kick|move|flutter|wiggle|active)\b/.test(q)) {
    return {
      title: 'Tiny Wiggles',
      mood: 'excited',
      text: 'Mommy, I love wiggling around when I hear your sweet voice! Put your hand on your belly and feel me say hello!',
    };
  }
  if (/\b(sleep|tired|rest|night|nap|bed|exhaust)\b/.test(q)) {
    return {
      title: 'Cozy Rest',
      mood: 'calm',
      text: "Mommy, please rest and get cozy... When you close your eyes and breathe slowly, I feel so peaceful right beside you.",
    };
  }
  if (/\b(love|miss|hug|kiss|happy|sad|scared|worried)\b/.test(q)) {
    return {
      title: 'All My Love for Mommy',
      mood: 'calm',
      text: `Mommy, I love you so much! You don't have to worry—your ${nick} is safe and cozy, and your love is everything I need.`,
    };
  }
  if (/\b(big|size|grow|week|how are you)\b/.test(q)) {
    return {
      title: `Growing in Week ${week}`,
      mood: 'excited',
      text: `Mommy, I'm growing bigger every single day in week ${week}! Thank you for taking such loving care of us!`,
    };
  }

  return {
    title: 'Baby Whisper for Mommy',
    mood: 'happy',
    text: `Mommy, I love hearing you talk to me! Even in week ${week}, every gentle word from you makes me feel so loved and happy!`,
  };
}

export function prepareBabySpeechText(text: string): string {
  return ensureMommyPrefix(text)
    .replace(/\s*—\s*/g, ', ')
    .replace(/\.\.\./g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getBabySpeechRate(speed: string, style: string): number {
  let rate = 0.96;
  if (speed === 'slow') rate = 0.86;
  else if (speed === 'gentle_fast') rate = 1.04;
  if (style === 'calm_soothing' || style === 'gentle_lullaby') {
    rate = Math.min(rate, 0.9);
  }
  return rate;
}

export function getBabySpeechPitch(
  mood: BabyVoiceMood,
  voice: SpeechSynthesisVoice | null
): number {
  const childNative = voice ? isChildlikeVoice(voice) : false;
  if (childNative) {
    if (mood === 'calm') return 1.1;
    if (mood === 'excited') return 1.22;
    return 1.16;
  }
  if (mood === 'calm') return 1.22;
  if (mood === 'excited') return 1.34;
  return 1.28;
}

function clearTimers(): void {
  if (activeFallbackTimer !== null) {
    window.clearTimeout(activeFallbackTimer);
    activeFallbackTimer = null;
  }
  if (activeCadenceTimer !== null) {
    window.clearInterval(activeCadenceTimer);
    activeCadenceTimer = null;
  }
  if (activeRafId !== null) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
}

export function stopBabySpeech(): void {
  clearTimers();
  if (activeAudioEl) {
    activeAudioEl.onended = null;
    activeAudioEl.onerror = null;
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakBabyOptions {
  text: string;
  mood?: BabyVoiceMood;
  speed?: string;
  style?: string;
  preferredVoiceUri?: string;
  muted?: boolean;
  volume?: number;
  onStart?: () => void;
  onMouthChange?: (openAmount: number) => void;
  onEnd?: () => void;
}

function playLottieAudio(options: {
  volume: number;
  speed: string;
  onStart?: () => void;
  onMouthChange?: (openAmount: number) => void;
  onEnd?: () => void;
  onErrorFallback: () => void;
}): void {
  const { volume, speed, onStart, onMouthChange, onEnd, onErrorFallback } = options;

  const audio = new Audio(LOTTIE_AUDIO_SRC);
  audio.volume = volume;
  audio.playbackRate = speed === 'slow' ? 0.92 : speed === 'gentle_fast' ? 1.06 : 1.0;
  activeAudioEl = audio;

  let analyser: AnalyserNode | null = null;
  let dataArray: Uint8Array<ArrayBuffer> | null = null;

  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
      }
      if (sharedAudioCtx.state === 'suspended') {
        void sharedAudioCtx.resume();
      }
      const source = sharedAudioCtx.createMediaElementSource(audio);
      analyser = sharedAudioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyser.connect(sharedAudioCtx.destination);
      dataArray = new Uint8Array(analyser.frequencyBinCount);
    }
  } catch {
    analyser = null;
    dataArray = null;
  }

  const startLipSyncLoop = () => {
    if (analyser && dataArray) {
      const tick = () => {
        if (!activeAudioEl || activeAudioEl.paused || activeAudioEl.ended) return;
        analyser!.getByteTimeDomainData(dataArray!);
        let sumSq = 0;
        for (let i = 0; i < dataArray!.length; i += 1) {
          const centered = (dataArray![i] - 128) / 128;
          sumSq += centered * centered;
        }
        const rms = Math.sqrt(sumSq / dataArray!.length);
        const openAmount = Math.min(1, Math.max(0, (rms - 0.015) * 6.5));
        onMouthChange?.(openAmount);
        activeRafId = window.requestAnimationFrame(tick);
      };
      activeRafId = window.requestAnimationFrame(tick);
    } else {
      let step = 0;
      activeCadenceTimer = window.setInterval(() => {
        step += 1;
        onMouthChange?.(step % 2 === 0 ? 0.85 : 0.3);
      }, 170);
    }
  };

  audio.onplay = () => {
    onStart?.();
    startLipSyncLoop();
  };

  audio.onended = () => {
    clearTimers();
    activeAudioEl = null;
    onMouthChange?.(0);
    onEnd?.();
  };

  audio.onerror = () => {
    clearTimers();
    activeAudioEl = null;
    onErrorFallback();
  };

  audio.play().catch(() => {
    clearTimers();
    activeAudioEl = null;
    onErrorFallback();
  });
}

export function speakBabyDialogue(options: SpeakBabyOptions): { usedAudio: boolean } {
  const {
    text,
    mood = 'happy',
    speed = 'normal',
    style = 'warm_gentle',
    preferredVoiceUri,
    muted = getVoiceMuteState(),
    volume = getVoiceVolume(),
    onStart,
    onMouthChange,
    onEnd,
  } = options;

  stopBabySpeech();

  const spokenText = prepareBabySpeechText(text);
  const selectedUri = preferredVoiceUri ?? getPreferredVoiceUri();
  const useLottieMp3 = !selectedUri || selectedUri === LOTTIE_VOICE_ID;

  const runTextFallback = () => {
    onStart?.();
    let tick = 0;
    activeCadenceTimer = window.setInterval(() => {
      tick += 1;
      onMouthChange?.(tick % 2 === 0 ? 0.85 : 0.35);
    }, 220);

    const fallbackDuration = Math.min(6000, Math.max(2400, spokenText.length * 42));
    activeFallbackTimer = window.setTimeout(() => {
      clearTimers();
      onMouthChange?.(0);
      onEnd?.();
    }, fallbackDuration);
  };

  if (muted) {
    runTextFallback();
    return { usedAudio: false };
  }

  const speakWithBrowserTts = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      runTextFallback();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(spokenText);
    const chosenVoice = selectBabyVoice(selectedUri);
    if (chosenVoice) {
      utterance.voice = chosenVoice;
      utterance.lang = chosenVoice.lang || 'en-US';
    } else {
      utterance.lang = 'en-US';
    }

    utterance.rate = getBabySpeechRate(speed, style);
    utterance.pitch = getBabySpeechPitch(mood, chosenVoice);
    utterance.volume = volume;

    let sawBoundary = false;

    utterance.onstart = () => {
      onStart?.();
      onMouthChange?.(0.65);
      let step = 0;
      activeCadenceTimer = window.setInterval(() => {
        if (sawBoundary) return;
        step += 1;
        onMouthChange?.(step % 2 === 0 ? 0.85 : 0.3);
      }, 180);
    };

    utterance.onboundary = () => {
      sawBoundary = true;
      onMouthChange?.(0.95);
      window.setTimeout(() => {
        onMouthChange?.(0.35);
      }, 110);
    };

    utterance.onend = () => {
      clearTimers();
      onMouthChange?.(0);
      onEnd?.();
    };

    utterance.onerror = () => {
      clearTimers();
      onMouthChange?.(0);
      onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
  };

  if (useLottieMp3 && typeof Audio !== 'undefined') {
    playLottieAudio({
      volume,
      speed,
      onStart,
      onMouthChange,
      onEnd,
      onErrorFallback: speakWithBrowserTts,
    });
    return { usedAudio: true };
  }

  speakWithBrowserTts();
  return { usedAudio: typeof window !== 'undefined' && 'speechSynthesis' in window };
}
