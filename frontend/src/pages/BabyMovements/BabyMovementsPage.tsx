import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Footprints,
  Info,
  Minus,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { babyMovementsApi } from '../../services/api';
import type {
  BabyMovementOverview,
  MovementIntensity,
  MovementType,
} from '../../types/babyMovement';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const MOVEMENT_TYPES: { id: MovementType; label: string; emoji: string }[] = [
  { id: 'kick', label: 'Kick', emoji: '👣' },
  { id: 'flutter', label: 'Flutter', emoji: '🦋' },
  { id: 'roll', label: 'Roll', emoji: '🌊' },
  { id: 'stretch', label: 'Stretch', emoji: '✨' },
  { id: 'hiccup', label: 'Hiccup', emoji: '💫' },
];

const INTENSITY_OPTIONS: { id: MovementIntensity; label: string }[] = [
  { id: 'gentle', label: 'Gentle' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'strong', label: 'Strong' },
];

function formatMonthKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function currentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const BabyMovementsPage: React.FC = () => {
  const [overview, setOverview] = useState<BabyMovementOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Filters
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('');

  // Quick log form
  const [movementType, setMovementType] = useState<MovementType>('kick');
  const [intensity, setIntensity] = useState<MovementIntensity>('moderate');
  const [kickCount, setKickCount] = useState<number>(1);
  const [movementDate, setMovementDate] = useState<string>(() => formatDateISO(new Date()));
  const [movementTime, setMovementTime] = useState<string>(() => currentTimeHHMM());
  const [durationMinutes, setDurationMinutes] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await babyMovementsApi.getOverview({
        date: selectedDate || undefined,
        month: formatMonthKey(calendarMonth),
        movement_type: typeFilter || undefined,
        days: 14,
      });
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Baby Movements.');
    } finally {
      setLoading(false);
    }
  }, [calendarMonth, selectedDate, typeFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      await babyMovementsApi.createEntry({
        movement_date: movementDate,
        movement_time: movementTime,
        movement_type: movementType,
        intensity,
        kick_count: kickCount,
        duration_minutes: durationMinutes ? Number(durationMinutes) : null,
        notes: notes.trim() || null,
      });
      setNotes('');
      setDurationMinutes('');
      setKickCount(1);
      setMovementTime(currentTimeHHMM());
      setStatusMessage('Movement logged in your journal.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log movement.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickTap = async (type: MovementType) => {
    setSaving(true);
    setError(null);
    try {
      await babyMovementsApi.createEntry({
        movement_date: formatDateISO(new Date()),
        movement_time: currentTimeHHMM(),
        movement_type: type,
        intensity: 'moderate',
        kick_count: 1,
      });
      setStatusMessage(`Quick-logged 1 ${type}!`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not quick-log movement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id: number) => {
    try {
      await babyMovementsApi.deleteEntry(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete entry.');
    }
  };

  const calendarGrid = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startWeekday = firstDay.getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const summaryMap = new Map<string, number>();
    if (overview) {
      for (const item of overview.calendar_days) {
        summaryMap.set(item.date, item.total_kicks);
      }
    }

    const cells: Array<{ dateStr: string | null; dayNum: number | null; kicks: number }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ dateStr: null, dayNum: null, kicks: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: d, kicks: summaryMap.get(dateStr) || 0 });
    }
    return cells;
  }, [calendarMonth, overview]);

  const maxChartKicks = useMemo(() => {
    if (!overview) return 10;
    return Math.max(5, ...overview.daily_series.map((d) => d.total_kicks));
  }, [overview]);

  if (loading) {
    return <LoadingSpinner label="Loading Baby Movements..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Baby Movements unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Baby Movements
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Journal kicks, flutters, rolls, and stretches from {overview.baby_nickname} in Week {overview.current_week}.
          </p>
        </div>

        {/* One-tap quick log buttons */}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<Footprints className="h-3.5 w-3.5" />}
            onClick={() => handleQuickTap('kick')}
            disabled={saving}
          >
            +1 Kick
          </Button>
          <Button
            size="sm"
            variant="soft"
            leftIcon={<Sparkles className="h-3.5 w-3.5" />}
            onClick={() => handleQuickTap('flutter')}
            disabled={saving}
          >
            +1 Flutter
          </Button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="sm" className="bg-warm-cream/45 border-warm-rose/30">
          <p className="text-xs font-medium text-deep-sage/70">Today’s Movements</p>
          <p className="font-serif text-2xl font-semibold text-deep-sage mt-1">
            {overview.stats.today_kicks}
          </p>
          <p className="text-xs text-deep-sage/65 mt-0.5">Logged today</p>
        </Card>
        <Card padding="sm" className="bg-soft-sage/45 border-deep-sage/10">
          <p className="text-xs font-medium text-deep-sage/70">14-Day Daily Average</p>
          <p className="font-serif text-2xl font-semibold text-deep-sage mt-1">
            {overview.stats.average_daily_kicks}
          </p>
          <p className="text-xs text-deep-sage/65 mt-0.5">Movements per day</p>
        </Card>
        <Card padding="sm" className="bg-baby-blue/20 border-baby-blue/30">
          <p className="text-xs font-medium text-deep-sage/70">Favorite Movement</p>
          <p className="font-serif text-2xl font-semibold text-deep-sage mt-1 capitalize">
            {overview.stats.most_common_type || '—'}
          </p>
          <p className="text-xs text-deep-sage/65 mt-0.5">
            {overview.stats.total_kicks} total logged
          </p>
        </Card>
        <Card padding="sm" className="bg-white">
          <p className="text-xs font-medium text-deep-sage/70">Most Active Time</p>
          <p className="font-serif text-2xl font-semibold text-deep-sage mt-1">
            {overview.stats.most_active_period || '—'}
          </p>
          <p className="text-xs text-deep-sage/65 mt-0.5">
            Across {overview.stats.active_days} active days
          </p>
        </Card>
      </div>

      {/* Main Grid: Log Form + Chart & Calendar */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Detailed Movement Logger */}
        <Card className="lg:col-span-5">
          <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
            <Activity className="h-5 w-5 text-warm-rose" />
            <span>Log a Movement</span>
          </h2>

          <form onSubmit={handleCreateEntry} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-deep-sage mb-2">
                Movement Type
              </label>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3">
                {MOVEMENT_TYPES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMovementType(t.id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition ${
                      movementType === t.id
                        ? 'bg-deep-sage text-white border-deep-sage'
                        : 'bg-white text-deep-sage border-deep-sage/15 hover:bg-soft-sage/40'
                    }`}
                  >
                    <span>{t.emoji}</span>
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1.5">
                  Intensity
                </label>
                <div className="flex rounded-xl border border-deep-sage/15 overflow-hidden">
                  {INTENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIntensity(opt.id)}
                      className={`flex-1 py-2 text-xs font-medium transition ${
                        intensity === opt.id
                          ? 'bg-warm-rose/60 text-deep-sage'
                          : 'bg-white text-deep-sage/70 hover:bg-warm-cream/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1.5">
                  Count
                </label>
                <div className="flex items-center justify-between rounded-xl border border-deep-sage/15 bg-white px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setKickCount((c) => Math.max(1, c - 1))}
                    className="rounded-lg p-1 text-deep-sage hover:bg-soft-sage/50"
                    aria-label="Decrease count"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-deep-sage">{kickCount}</span>
                  <button
                    type="button"
                    onClick={() => setKickCount((c) => Math.min(200, c + 1))}
                    className="rounded-lg p-1 text-deep-sage hover:bg-soft-sage/50"
                    aria-label="Increase count"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">Date</label>
                <input
                  type="date"
                  value={movementDate}
                  onChange={(e) => setMovementDate(e.target.value)}
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">Time</label>
                <input
                  type="time"
                  value={movementTime}
                  onChange={(e) => setMovementTime(e.target.value)}
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">Mins (opt)</label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  placeholder="15"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-deep-sage mb-1">
                Personal Note (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Felt active after listening to music or having a snack..."
                className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
              />
            </div>

            <Button type="submit" isLoading={saving} className="w-full">
              Save Movement Entry
            </Button>
          </form>
        </Card>

        {/* Right: 14-Day Chart + Monthly Calendar */}
        <div className="lg:col-span-7 space-y-6">
          {/* 14-Day Trend Chart */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-baby-blue" />
                <span>14-Day Movement Rhythm</span>
              </h2>
              <span className="text-xs text-deep-sage/65">Daily total movements</span>
            </div>

            <div className="flex items-end gap-1.5 sm:gap-2 h-36 pt-4">
              {overview.daily_series.map((day) => {
                const heightPct =
                  day.total_kicks > 0
                    ? Math.max(12, Math.round((day.total_kicks / maxChartKicks) * 100))
                    : 4;
                const isSelected = selectedDate === day.date;
                const shortLabel = day.date.slice(8, 10);
                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() =>
                      setSelectedDate((prev) => (prev === day.date ? null : day.date))
                    }
                    title={`${day.date}: ${day.total_kicks} movements`}
                    className="flex-1 flex flex-col items-center gap-1.5 group h-full justify-end"
                  >
                    <span className="text-[10px] font-medium text-deep-sage/75 opacity-0 group-hover:opacity-100 transition">
                      {day.total_kicks}
                    </span>
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-lg transition-all ${
                        isSelected
                          ? 'bg-deep-sage'
                          : day.total_kicks > 0
                          ? 'bg-warm-rose hover:bg-warm-rose/80'
                          : 'bg-deep-sage/10'
                      }`}
                    />
                    <span className="text-[10px] text-deep-sage/65">{shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Monthly Calendar */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-warm-rose" />
                <span>
                  {calendarMonth.toLocaleString(undefined, { month: 'long', year: 'numeric' })}
                </span>
              </h2>
              <div className="flex items-center gap-1.5">
                {selectedDate && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedDate(null)}
                  >
                    Clear Filter
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                    )
                  }
                  className="rounded-lg p-1.5 text-deep-sage hover:bg-soft-sage/50"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCalendarMonth(
                      (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                    )
                  }
                  className="rounded-lg p-1.5 text-deep-sage hover:bg-soft-sage/50"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-deep-sage/60 mb-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarGrid.map((cell, idx) => {
                if (!cell.dateStr || !cell.dayNum) {
                  return <div key={`empty-${idx}`} className="h-10" />;
                }
                const isSelected = selectedDate === cell.dateStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() =>
                      setSelectedDate((prev) => (prev === cell.dateStr ? null : cell.dateStr))
                    }
                    className={`h-10 rounded-xl flex flex-col items-center justify-center text-xs transition border ${
                      isSelected
                        ? 'bg-deep-sage text-white border-deep-sage'
                        : cell.kicks > 0
                        ? 'bg-warm-cream/80 text-deep-sage border-warm-rose/40 hover:bg-warm-rose/30'
                        : 'bg-white text-deep-sage/75 border-deep-sage/10 hover:bg-soft-sage/30'
                    }`}
                  >
                    <span className="font-medium leading-none">{cell.dayNum}</span>
                    {cell.kicks > 0 && (
                      <span
                        className={`text-[9px] mt-0.5 leading-none ${
                          isSelected ? 'text-white/90' : 'text-deep-sage/75'
                        }`}
                      >
                        {cell.kicks}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Movement Journal History */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
          <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2">
            <Clock className="h-5 w-5 text-deep-sage" />
            <span>
              Movement Journal {selectedDate ? `(${selectedDate})` : ''}
            </span>
          </h2>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                typeFilter === ''
                  ? 'bg-deep-sage text-white'
                  : 'bg-soft-sage/40 text-deep-sage hover:bg-soft-sage/70'
              }`}
            >
              All
            </button>
            {MOVEMENT_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  typeFilter === t.id
                    ? 'bg-deep-sage text-white'
                    : 'bg-soft-sage/40 text-deep-sage hover:bg-soft-sage/70'
                }`}
              >
                {t.emoji} {t.label}
              </button>
            ))}
          </div>
        </div>

        {overview.entries.length === 0 ? (
          <p className="text-sm text-deep-sage/65 py-4 text-center">
            No movements logged for this filter yet. Tap “+1 Kick” or use the form above whenever you feel {overview.baby_nickname} move.
          </p>
        ) : (
          <div className="divide-y divide-deep-sage/10">
            {overview.entries.map((entry) => {
              const typeMeta = MOVEMENT_TYPES.find((t) => t.id === entry.movement_type);
              return (
                <div
                  key={entry.id}
                  className="py-3 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-warm-cream px-2.5 py-0.5 text-xs font-semibold text-deep-sage capitalize">
                        {typeMeta?.emoji} {entry.movement_type}
                      </span>
                      <span className="rounded-full bg-soft-sage/70 px-2.5 py-0.5 text-xs font-medium text-deep-sage capitalize">
                        {entry.intensity} • {entry.kick_count}x
                      </span>
                      <span className="text-xs text-deep-sage/65">
                        {entry.movement_date} at {entry.movement_time} • Week {entry.pregnancy_week}
                        {entry.duration_minutes ? ` • ${entry.duration_minutes} min` : ''}
                      </span>
                    </div>
                    {entry.notes && (
                      <p className="text-sm text-deep-sage/85">{entry.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="rounded-lg p-1.5 text-deep-sage/45 hover:bg-red-50 hover:text-red-600 transition shrink-0"
                    aria-label="Delete movement entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Educational Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl bg-warm-cream/65 border border-warm-rose/30 px-4 py-3 text-xs text-deep-sage/85">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-deep-sage" />
        <p>{overview.educational_note}</p>
      </div>
    </div>
  );
};
