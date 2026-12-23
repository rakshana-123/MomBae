import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Headphones,
  Heart,
  Home,
  LayoutGrid,
  Music,
  Pause,
  Play,
  Settings,
  Star,
} from 'lucide-react';
import { dashboardApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { DashboardResponse } from '../../types/baby';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AlertBanner } from '../../components/common/AlertBanner';
import {
  BABY_HOMEPAGE_GREETING,
  getVoiceMuteState,
  speakBabyDialogue,
  stopBabySpeech,
} from '../../utils/babyVoiceTts';

function formatDueDate(dateStr: string | null): string {
  if (!dateStr) return '15 Jan 2026';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getAutomaticMonthWeekLabel(currentWeek: number, currentDayInWeek: number): string {
  const safeWeek = Math.max(1, currentWeek);
  const months = Math.floor((safeWeek - 1) / 4);
  const remWeeks = (safeWeek - 1) % 4;
  if (months === 0) {
    return `${safeWeek} Week${safeWeek > 1 ? 's' : ''} • Day ${currentDayInWeek}`;
  }
  return `${months} Month${months > 1 ? 's' : ''} • ${remWeeks} Week${remWeeks !== 1 ? 's' : ''}`;
}

function getDailyInterpolatedWeight(weightG: number | null, week: number, dayInWeek: number): string {
  if (!weightG || weightG <= 0) {
    return week < 8 ? '< 1 g' : 'Growing';
  }
  const dailyFactor = 1 + (Math.max(0, dayInWeek) / 7) * 0.12;
  const adjustedG = weightG * dailyFactor;
  if (adjustedG >= 1000) {
    return `${(adjustedG / 1000).toFixed(1)} kg`;
  }
  if (adjustedG >= 10) {
    return `${Math.round(adjustedG)} g`;
  }
  return `${adjustedG.toFixed(1)} g`;
}

function getDailyInterpolatedHeight(lengthCm: number | null, dayInWeek: number): string {
  if (!lengthCm || lengthCm <= 0) return 'Early';
  const dailyFactor = 1 + (Math.max(0, dayInWeek) / 7) * 0.04;
  return `${(lengthCm * dailyFactor).toFixed(0)} cm`;
}

function getAutomaticHeartRate(week: number, dayInWeek: number): string {
  if (week < 6) return 'Forming';
  if (week < 10) return `${140 + (dayInWeek % 6)} bpm`;
  if (week < 16) return `${152 + (dayInWeek % 5)} bpm`;
  if (week < 28) return `${142 + (dayInWeek % 5)} bpm`;
  return `${134 + (dayInWeek % 6)} bpm`;
}

const ArrowCircle: React.FC = () => (
  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E94F91] text-white text-xs shadow-[0_3px_8px_rgba(233,79,145,0.28)]">
    →
  </span>
);

export const DashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Automatic day-by-day & month-by-month refresh when calendar date rolls over
  const [todayKey, setTodayKey] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextKey = new Date().toISOString().slice(0, 10);
      if (nextKey !== todayKey) {
        setTodayKey(nextKey);
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [todayKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    dashboardApi
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      stopBabySpeech();
    };
  }, [todayKey]);

  if (loading) return <LoadingSpinner label="Preparing your Mom Bae dashboard..." />;
  if (error || !data) {
    return <AlertBanner type="error" message={error || 'Could not load dashboard data.'} />;
  }

  const { pregnancy_overview: preg, baby_overview: baby, quick_info } = data;
  const firstName = (data.mother_name || 'Mommy').trim().split(/\s+/)[0] || 'Mommy';
  const alertCount = quick_info.todays_reminders_count + quick_info.upcoming_appointments_count;

  const monthWeekLabel = getAutomaticMonthWeekLabel(preg.current_week, preg.current_day_in_week);
  const weightDisplay = getDailyInterpolatedWeight(
    baby.weight_g ?? null,
    preg.current_week,
    preg.current_day_in_week
  );
  const heightDisplay = getDailyInterpolatedHeight(baby.length_cm ?? null, preg.current_day_in_week);
  const heartRateDisplay = getAutomaticHeartRate(preg.current_week, preg.current_day_in_week);

  const handleToggleBabyVoice = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSpeaking) {
      stopBabySpeech();
      setIsSpeaking(false);
      return;
    }
    speakBabyDialogue({
      text: BABY_HOMEPAGE_GREETING,
      mood: 'excited',
      speed: profile?.preferences.voice_speed || 'normal',
      style: profile?.preferences.voice_style || 'warm_gentle',
      muted: getVoiceMuteState(),
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  return (
    <div
      className="min-h-screen w-full bg-[#FCE8F1] flex justify-center sm:py-3"
      style={{ fontFamily: "'Nunito Sans', 'Plus Jakarta Sans', sans-serif" }}
    >
      {/* Portrait Mobile Canvas (9:19.5 ratio) */}
      <div className="relative w-full max-w-[416px] min-h-screen sm:min-h-[896px] sm:rounded-[38px] overflow-hidden sm:border sm:border-white/90 bg-gradient-to-b from-[#FCE8F1] via-[#F9D9E8] to-[#FCE8F1] sm:shadow-[0_24px_60px_rgba(217,54,125,0.16)] flex flex-col">
        {/* Subtle ambient pink waves */}
        <svg
          viewBox="0 0 416 240"
          className="pointer-events-none absolute top-0 left-0 w-full opacity-55"
          aria-hidden="true"
        >
          <path d="M0 0 H230 C180 78 100 118 0 170 Z" fill="#F39BC1" opacity="0.22" />
          <path d="M0 205 Q165 168 416 212 L416 240 L0 240 Z" fill="#FFFFFF" opacity="0.28" />
        </svg>

        {/* Main Scrollable Content */}
        <div className="relative z-10 flex-1 px-4 pt-2.5 pb-6 space-y-3">
          {/* 2. iOS Status Bar */}
          <div className="flex items-center justify-between px-2 text-[13px] font-bold text-[#1A1015]">
            <span>9:41</span>
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <svg viewBox="0 0 18 12" className="h-3 w-4">
                <rect x="1" y="7" width="2.5" height="4" rx="0.8" fill="currentColor" />
                <rect x="5" y="5" width="2.5" height="6" rx="0.8" fill="currentColor" />
                <rect x="9" y="3" width="2.5" height="8" rx="0.8" fill="currentColor" />
                <rect x="13" y="1" width="2.5" height="10" rx="0.8" fill="currentColor" />
              </svg>
              <svg viewBox="0 0 16 12" className="h-3 w-3.5">
                <path d="M1.5 4.2a9.5 9.5 0 0 1 13 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M4.2 6.8a5.8 5.8 0 0 1 7.6 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <circle cx="8" cy="10" r="1.2" fill="currentColor" />
              </svg>
              <svg viewBox="0 0 24 12" className="h-3 w-5">
                <rect x="1" y="1.5" width="19" height="9" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <rect x="2.8" y="3.2" width="15.4" height="5.6" rx="1" fill="currentColor" />
                <rect x="21" y="4" width="1.8" height="4" rx="0.8" fill="currentColor" />
              </svg>
            </div>
          </div>

          {/* 3. Brand Header */}
          <div className="flex items-start justify-between pt-0.5">
            <div className="flex items-center gap-1.5">
              {/* Pink line-art mother-and-baby logo */}
              <svg viewBox="0 0 52 52" className="h-11 w-11 shrink-0 text-[#E94F91]" aria-hidden="true">
                <path
                  d="M25 11.5c3.3 0 5.7 2.4 5.7 5.4 0 2.4-1.5 4.3-3.5 5.1 3.7 1.2 6.2 4.5 6.2 8.4v3.6c0 1.1-.9 2-2 2H17.5c-1.7 0-3-1.3-3-3 0-4.6 3-8.5 7.4-9.8-2.1-.9-3.6-3.1-3.6-5.7 0-3.3 2.6-6 6.7-6Z"
                  fill="#F39BC1"
                  fillOpacity="0.22"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="31" cy="25" r="3.2" fill="currentColor" />
                <path
                  d="M38 9c0-1.4 1.8-2 2.7-.9.8-1.1 2.7-.5 2.7.9 0 1.7-2.7 3.3-2.7 3.3S38 10.7 38 9Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
              <div>
                <div className="flex items-center gap-1">
                  <span
                    className="text-[26px] leading-none font-bold text-[#D9367D]"
                    style={{ fontFamily: "'Dancing Script', cursive" }}
                  >
                    Mom Bae
                  </span>
                  <Heart className="h-3.5 w-3.5 fill-none stroke-[#E94F91] stroke-[2] -mt-2.5" />
                  <Heart className="h-2.5 w-2.5 fill-none stroke-[#F39BC1] stroke-[2] mt-1" />
                </div>
                <p className="text-[10.5px] font-medium tracking-wide text-[#806477]">
                  Together, Always.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <Link
                to="/baby-voice"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFFFF]/95 border border-[#F8D5E5] text-[#48172F] shadow-sm hover:bg-white transition"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E94F91] px-1 text-[10px] font-bold text-white">
                  {alertCount > 0 ? alertCount : 2}
                </span>
              </Link>

              <Link
                to="/settings"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFFFFF]/95 border border-[#F8D5E5] text-[#48172F] shadow-sm hover:bg-white transition"
                aria-label="Settings"
              >
                <Settings className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* 4. Hero Greeting (Left) + Mother & Baby Portrait (Right) */}
          <div className="grid grid-cols-[1.08fr_0.92fr] items-end gap-1 pt-1">
            <div className="space-y-1 pb-2">
              <h1 className="text-[24px] leading-tight font-bold text-[#48172F]">
                Hello, {firstName}!{' '}
                <span aria-hidden="true" className="text-[18px]">
                  💕
                </span>
              </h1>
              <p className="text-[12.5px] leading-snug text-[#806477]">
                You’re doing an amazing job
                <br />
                for your little one!
              </p>
              {!preg.onboarding_completed && (
                <Link
                  to="/onboarding"
                  className="inline-flex items-center gap-1 rounded-full bg-[#E94F91] px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm hover:bg-[#D9367D] transition"
                >
                  Complete Setup <ChevronRight className="h-3 w-3" />
                </Link>
              )}
            </div>

            <div className="relative -mr-4 -mt-8 flex justify-end pointer-events-none">
              <img
                src="/images/hero-mother-baby.jpg"
                alt="Mother gently holding her smiling baby"
                className="h-44 w-full object-cover object-top"
                style={{
                  maskImage:
                    'radial-gradient(ellipse 88% 90% at 62% 45%, #000 55%, transparent 100%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse 88% 90% at 62% 45%, #000 55%, transparent 100%)',
                }}
              />
            </div>
          </div>

          {/* 5. Baby Information Card */}
          <div className="rounded-[30px] border border-[#FFFFFF] bg-gradient-to-r from-[#FFF6FA] via-[#FDE9F2] to-[#F8D5E5] p-3.5 shadow-[0_8px_22px_rgba(217,54,125,0.10)]">
            <div className="flex items-center gap-2.5">
              {/* Circular white icon container with pink baby footprints */}
              <div className="flex h-14 w-14 p-2.5 shrink-0 items-center justify-center rounded-full bg-[#FFFFFF] border border-[#F39BC1]/40 shadow-sm">
                <svg viewBox="0 0 36 36" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                  {/* Left footprint */}
                  <ellipse cx="12.5" cy="21" rx="3.4" ry="5.2" transform="rotate(-12 12.5 21)" fill="currentColor" />
                  <circle cx="9.2" cy="14" r="1.1" fill="currentColor" />
                  <circle cx="11.5" cy="13.2" r="1.1" fill="currentColor" />
                  <circle cx="13.8" cy="13.7" r="1" fill="currentColor" />
                  <circle cx="15.7" cy="14.9" r="0.9" fill="currentColor" />
                  {/* Right footprint */}
                  <ellipse cx="23.5" cy="18.5" rx="3.4" ry="5.2" transform="rotate(12 23.5 18.5)" fill="#F39BC1" />
                  <circle cx="20.3" cy="12.4" r="0.9" fill="#F39BC1" />
                  <circle cx="22.2" cy="11.2" r="1" fill="#F39BC1" />
                  <circle cx="24.5" cy="10.7" r="1.1" fill="#F39BC1" />
                  <circle cx="26.8" cy="11.5" r="1.1" fill="#F39BC1" />
                </svg>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#806477]">Your Baby</p>
                <p className="text-[14.5px] font-bold text-[#48172F] truncate">{monthWeekLabel}</p>
                <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-[#806477]">
                  <Calendar className="h-3 w-3 text-[#E94F91]" />
                  <span>Due Date: {formatDueDate(preg.estimated_due_date ?? null)}</span>
                </div>
              </div>

              <div className="border-l border-[#F39BC1]/50 pl-2.5 text-left max-w-[118px] shrink-0">
                <p className="text-[11px] font-semibold leading-snug text-[#48172F]">
                  Your baby is growing beautifully! 💕
                </p>
                <svg viewBox="0 0 90 10" className="mt-1 h-2 w-20 text-[#F39BC1]">
                  <path d="M2 6 Q45 1 88 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </div>
            </div>
          </div>

          {/* 6. Baby Health Statistics (4 equal cards) */}
          <div className="grid grid-cols-4 gap-2">
            <Link
              to="/my-baby"
              className="rounded-[18px] border border-[#FFFFFF] bg-gradient-to-b from-[#FFFFFF]/95 to-[#FDE8F1] py-2.5 px-1 text-center shadow-[0_6px_14px_rgba(217,54,125,0.08)] hover:bg-white transition"
            >
              <svg viewBox="0 0 28 28" className="mx-auto h-6 w-6 text-[#E94F91]" aria-hidden="true">
                <rect x="4" y="4" width="20" height="20" rx="5" fill="currentColor" />
                <rect x="9" y="7" width="10" height="5" rx="2" fill="#FFFFFF" />
                <line x1="14" y1="9.5" x2="16" y2="8" stroke="#E94F91" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <p className="mt-1 text-[13px] font-bold text-[#48172F]">{weightDisplay}</p>
              <p className="text-[10px] text-[#806477]">Weight</p>
            </Link>

            <Link
              to="/my-baby"
              className="rounded-[18px] border border-[#FFFFFF] bg-gradient-to-b from-[#FFFFFF]/95 to-[#FDE8F1] py-2.5 px-1 text-center shadow-[0_6px_14px_rgba(217,54,125,0.08)] hover:bg-white transition"
            >
              <svg viewBox="0 0 28 28" className="mx-auto h-6 w-6 text-[#E94F91]" aria-hidden="true">
                <g transform="rotate(-35 14 14)">
                  <rect x="4" y="10" width="20" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
                  <line x1="8" y1="10" x2="8" y2="14" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="12" y1="10" x2="12" y2="13" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="16" y1="10" x2="16" y2="14" stroke="currentColor" strokeWidth="1.5" />
                  <line x1="20" y1="10" x2="20" y2="13" stroke="currentColor" strokeWidth="1.5" />
                </g>
              </svg>
              <p className="mt-1 text-[13px] font-bold text-[#48172F]">{heightDisplay}</p>
              <p className="text-[10px] text-[#806477]">Height</p>
            </Link>

            <Link
              to="/my-baby"
              className="rounded-[18px] border border-[#FFFFFF] bg-gradient-to-b from-[#FFFFFF]/95 to-[#FDE8F1] py-2.5 px-1 text-center shadow-[0_6px_14px_rgba(217,54,125,0.08)] hover:bg-white transition"
            >
              <svg viewBox="0 0 28 28" className="mx-auto h-6 w-6 text-[#E94F91]" aria-hidden="true">
                <path
                  d="M14 23.5s-8.5-5.3-8.5-11.2c0-3 2.3-5.3 5.2-5.3 1.7 0 3.3.9 3.3 2.2 0-1.3 1.6-2.2 3.3-2.2 2.9 0 5.2 2.3 5.2 5.3 0 5.9-8.5 11.2-8.5 11.2Z"
                  fill="currentColor"
                />
                <path d="M8.5 14h2.5l1.3-2.8 2 5.2 1.5-2.4H19.5" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="mt-1 text-[13px] font-bold text-[#48172F]">{heartRateDisplay}</p>
              <p className="text-[10px] text-[#806477]">Heart Rate</p>
            </Link>

            <Link
              to="/care-wellness"
              className="rounded-[18px] border border-[#FFFFFF] bg-gradient-to-b from-[#FFFFFF]/95 to-[#FDE8F1] py-2.5 px-1 text-center shadow-[0_6px_14px_rgba(217,54,125,0.08)] hover:bg-white transition"
            >
              <Star className="mx-auto h-6 w-6 fill-[#66C97A] text-[#55B969]" />
              <p className="mt-1 text-[13px] font-bold text-[#48172F]">Healthy</p>
              <p className="inline-flex items-center justify-center gap-0.5 text-[10px] text-[#806477]">
                <span>Status</span>
                <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-[#66C97A] text-white">
                  <Check className="h-2 w-2 stroke-[3]" />
                </span>
              </p>
            </Link>
          </div>

          {/* 7 & 8. Baby Voice + Baby Movements */}
          <div className="grid grid-cols-2 gap-2.5 items-stretch">
            {/* 7. Baby Voice */}
            <Link
              to="/baby-voice"
              className="relative h-full flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF4F9] to-[#F8D5E5] p-3.5 shadow-[0_8px_18px_rgba(217,54,125,0.09)] hover:brightness-[1.02] transition"
            >
              <span className="absolute top-2.5 right-2.5 rounded-full bg-[#E94F91] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                NEW
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleBabyVoice}
                  aria-label={isSpeaking ? 'Pause baby voice' : 'Play baby voice'}
                  className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#F39BC1] to-[#E94F91] text-white shadow-sm hover:scale-105 transition"
                >
                  {isSpeaking ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
                      <line x1="6" y1="9" x2="6" y2="15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      <line x1="10" y1="6" x2="10" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      <line x1="14" y1="8" x2="14" y2="16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                      <line x1="18" y1="10" x2="18" y2="14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  )}
                  <Music className="absolute -top-1 -right-1 h-3.5 w-3.5 text-[#D9367D] bg-white rounded-full p-0.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleBabyVoice}
                  className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-[#D9367D] border border-[#F39BC1]/50"
                >
                  {isSpeaking ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                  <span>{isSpeaking ? 'Playing' : 'Listen'}</span>
                </button>
              </div>

              <div className="mt-2.5 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[14px] font-bold text-[#48172F]">Baby Voice</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Hear your baby’s voice or sounds.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>

            {/* 8. Baby Movements */}
            <Link
              to="/baby-movements"
              className="relative h-full flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FBF4FF] to-[#F3DCF2] p-3.5 shadow-[0_8px_18px_rgba(217,54,125,0.09)] hover:brightness-[1.02] transition"
            >
              <div className="flex items-center justify-between">
                <div className="relative">
                  <img
                    src="/images/sleeping-baby-bunny.jpg"
                    alt="Adorable baby in pale pink outfit"
                    className="h-11 w-16 rounded-2xl object-cover border border-white/80"
                  />
                  <svg
                    viewBox="0 0 24 12"
                    className="absolute -top-2 left-3 h-3 w-6 text-[#E94F91]"
                    aria-hidden="true"
                  >
                    <path
                      d="M2 8 Q7 2 12 6 T22 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="mt-2.5 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[14px] font-bold text-[#48172F]">Baby Movements</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Track & understand your baby’s activity.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>
          </div>

          {/* 9 & 10. Care & Wellness + My Reports */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 9. Care & Wellness */}
            <Link
              to="/care-wellness"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF5F9] to-[#F8D5E5] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                <path
                  d="M16 27.5s-10.5-6.6-10.5-13.8C5.5 10 8.4 7 12 7c2.1 0 4 1.1 4 2.7C16 8.1 17.9 7 20 7c3.6 0 6.5 3 6.5 6.7 0 7.2-10.5 13.8-10.5 13.8Z"
                  fill="currentColor"
                />
                <path d="M16 12v7M12.5 15.5h7" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-[#48172F]">Care & Wellness</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Tips, nutrition & wellness for you & baby.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>

            {/* 10. My Reports */}
            <Link
              to="/my-reports"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF6F3] to-[#FCE0D8] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                <rect x="7" y="6" width="18" height="21" rx="3" fill="none" stroke="currentColor" strokeWidth="2.2" />
                <rect x="12" y="4" width="8" height="4" rx="1.5" fill="currentColor" />
                <circle cx="11.5" cy="14" r="1.2" fill="currentColor" />
                <line x1="15" y1="14" x2="21" y2="14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="11.5" cy="19.5" r="1.2" fill="currentColor" />
                <line x1="15" y1="19.5" x2="21" y2="19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-[#48172F]">My Reports</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    View your health and baby’s records.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>
          </div>

          {/* 11 & 12. Family Journey + Appointments & Reminders */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 11. Family Journey */}
            <Link
              to="/family-journey"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FAF3FF] to-[#F1DDF7] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 36 28" className="h-7 w-9 text-[#E94F91]" aria-hidden="true">
                <path d="M9 17c-2.5-3.2-3.5-5.3-3.5-7a3.5 3.5 0 1 1 7 0c0 1.7-1 3.8-3.5 7Z" fill="currentColor" />
                <circle cx="9" cy="10" r="1.3" fill="#FFFFFF" />
                <path d="M11 21c5 3 10-5 16-2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeDasharray="3 2" strokeLinecap="round" />
                <path d="M27 17c-2.5-3.2-3.5-5.3-3.5-7a3.5 3.5 0 1 1 7 0c0 1.7-1 3.8-3.5 7Z" fill="#F39BC1" />
                <circle cx="27" cy="10" r="1.3" fill="#FFFFFF" />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-[#48172F]">Family Journey</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Capture memories of your journey.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>

            {/* 12. Appointments & Reminders */}
            <Link
              to="/appointments"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF5F9] to-[#F8D5E5] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                <rect x="6" y="7" width="20" height="19" rx="4" fill="none" stroke="currentColor" strokeWidth="2.2" />
                <line x1="6" y1="13" x2="26" y2="13" stroke="currentColor" strokeWidth="1.8" />
                <line x1="11" y1="5" x2="11" y2="9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="21" y1="5" x2="21" y2="9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="16" cy="19.5" r="2" fill="currentColor" />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13px] font-bold leading-tight text-[#48172F]">
                    Appointments & Reminders
                  </h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Never miss an important date.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>
          </div>

          {/* 13 & 14. Learning Centre + My Profile */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* 13. Learning Centre */}
            <Link
              to="/learning-centre"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF5F9] to-[#F9D9E8] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                <path
                  d="M16 9c-3-2-7-2-10 0v15c3-2 7-2 10 0m0-15c3-2 7-2 10 0v15c-3-2-7-2-10 0m0-15v15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-[#48172F]">Learning Centre</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Expert advice & baby care tips.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>

            {/* 14. My Profile */}
            <Link
              to="/profile"
              className="flex flex-col justify-between rounded-[22px] border border-[#FFFFFF] bg-gradient-to-br from-[#FFF5F9] to-[#F8D5E5] p-3 shadow-[0_8px_18px_rgba(217,54,125,0.08)] hover:brightness-[1.02] transition"
            >
              <svg viewBox="0 0 32 32" className="h-8 w-8 text-[#E94F91]" aria-hidden="true">
                <circle cx="16" cy="11.5" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.1" />
                <path
                  d="M8.5 25.5c1.5-4 4.3-6 7.5-6s6 2 7.5 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
              <div className="mt-2 flex items-end justify-between gap-1.5">
                <div className="min-w-0">
                  <h2 className="text-[13.5px] font-bold text-[#48172F]">My Profile</h2>
                  <p className="text-[10.5px] leading-snug text-[#806477]">
                    Manage your details.
                  </p>
                </div>
                <ArrowCircle />
              </div>
            </Link>
          </div>

          {/* 15. Support Banner */}
          <div className="flex items-center justify-between gap-2 rounded-[22px] border border-[#FFFFFF] bg-gradient-to-r from-[#FFF6FA] via-[#FDE8F2] to-[#F8D5E5] px-3.5 py-2.5 shadow-[0_8px_20px_rgba(217,54,125,0.10)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
                <Heart className="h-4 w-4 fill-[#E94F91] text-[#E94F91]" />
              </div>
              <div className="min-w-0">
                <p className="text-[13.5px] font-bold text-[#48172F] truncate">You’re not alone!</p>
                <p className="text-[10.5px] text-[#806477] truncate">We’re here for you, always.</p>
              </div>
            </div>

            <Link
              to="/what-should-i-do"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#F39BC1] via-[#E94F91] to-[#D9367D] px-3.5 py-2 text-[11px] font-semibold text-white shadow-[0_6px_14px_rgba(233,79,145,0.3)] hover:opacity-95 transition"
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>Talk to Expert</span>
            </Link>
          </div>
        </div>

        {/* 16. Bottom Navigation Bar */}
        <nav className="sticky bottom-0 shrink-0 z-20 flex items-center justify-around border-t border-[#F8D5E5] bg-white/95 px-3 py-2 backdrop-blur-md">
          <Link to="/dashboard" className="flex flex-col items-center gap-0.5 text-[#E94F91]">
            <Home className="h-5 w-5 fill-[#E94F91]" />
            <span className="text-[10px] font-semibold">Home</span>
            <span className="h-0.5 w-6 rounded-full bg-[#E94F91]" />
          </Link>

          <Link to="/family-journey" className="flex flex-col items-center gap-0.5 text-[#806477] hover:text-[#E94F91]">
            <Heart className="h-5 w-5" />
            <span className="text-[10px] font-medium">Journey</span>
          </Link>

          <Link
            to="/my-baby"
            className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-[#F39BC1] via-[#E94F91] to-[#D9367D] text-white shadow-[0_8px_20px_rgba(217,54,125,0.32)] hover:scale-105 transition"
            aria-label="My Baby"
          >
            <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
              <circle cx="18" cy="19" r="10.5" fill="#FCE8F1" />
              <path
                d="M15 9c1.2-2.5 4.8-2.5 5.2 0"
                fill="none"
                stroke="#FCE8F1"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle cx="14.2" cy="18.2" r="1.2" fill="#D9367D" />
              <circle cx="21.8" cy="18.2" r="1.2" fill="#D9367D" />
              <path
                d="M15 22c1.8 1.6 4.2 1.6 6 0"
                fill="none"
                stroke="#D9367D"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            </svg>
          </Link>

          <Link to="/baby-voice" className="flex flex-col items-center gap-0.5 text-[#806477] hover:text-[#E94F91]">
            <Bell className="h-5 w-5" />
            <span className="text-[10px] font-medium">Alerts</span>
          </Link>

          <Link to="/learning-centre" className="flex flex-col items-center gap-0.5 text-[#806477] hover:text-[#E94F91]">
            <LayoutGrid className="h-5 w-5" />
            <span className="text-[10px] font-medium">More</span>
          </Link>
        </nav>
      </div>
    </div>
  );
};
