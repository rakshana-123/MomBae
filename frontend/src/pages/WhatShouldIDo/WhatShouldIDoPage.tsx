import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  HeartHandshake,
  PhoneCall,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { whatShouldIDoApi } from '../../services/api';
import type { SymptomGuideCard, WhatShouldIDoOverview } from '../../types/wellness';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const URGENCY_FILTERS = [
  { id: '', label: 'All Guides' },
  { id: 'self_care', label: 'Home Comfort' },
  { id: 'call_doctor', label: 'Call Doctor' },
  { id: 'urgent_emergency', label: 'Urgent Care' },
];

const URGENCY_BADGE: Record<string, { label: string; classes: string }> = {
  self_care: {
    label: 'Home Comfort',
    classes: 'bg-soft-sage text-deep-sage',
  },
  call_doctor: {
    label: 'Call Doctor Same Day',
    classes: 'bg-warm-cream text-deep-sage border border-warm-rose/50',
  },
  urgent_emergency: {
    label: 'Urgent Medical Care',
    classes: 'bg-red-100 text-red-800 border border-red-200',
  },
};

export const WhatShouldIDoPage: React.FC = () => {
  const [overview, setOverview] = useState<WhatShouldIDoOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [urgencyFilter, setUrgencyFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loggingKey, setLoggingKey] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await whatShouldIDoApi.getOverview({
        urgency: urgencyFilter || undefined,
        q: searchQuery.trim() || undefined,
      });
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load symptom guide.');
    } finally {
      setLoading(false);
    }
  }, [urgencyFilter, searchQuery]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleLogSymptom = async (card: SymptomGuideCard) => {
    setLoggingKey(card.key);
    setError(null);
    try {
      const severity =
        card.urgency === 'urgent_emergency'
          ? 'urgent'
          : card.urgency === 'call_doctor'
          ? 'moderate'
          : 'mild';
      const created = await whatShouldIDoApi.createLog({
        symptom_key: card.key,
        symptom_title: card.title,
        severity,
        notes: `Noted during Week ${overview?.current_week || ''}`,
      });
      setOverview((prev) =>
        prev ? { ...prev, recent_logs: [created, ...prev.recent_logs] } : prev
      );
      setStatusMessage(`Saved "${card.title}" to your visit notes.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save symptom note.');
    } finally {
      setLoggingKey(null);
    }
  };

  const handleDeleteLog = async (id: number) => {
    try {
      await whatShouldIDoApi.deleteLog(id);
      setOverview((prev) =>
        prev ? { ...prev, recent_logs: prev.recent_logs.filter((l) => l.id !== id) } : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading guidance..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Symptom guide unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
          What Should I Do?
        </h1>
        <p className="text-sm text-deep-sage/75 mt-1">
          Clear, calm guidance for common pregnancy symptoms and warning signs in Week {overview.current_week}.
        </p>
      </div>

      {/* Emergency Banner */}
      <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3.5 flex items-start gap-3 text-sm text-red-900">
        <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">When in doubt, always trust your instincts</p>
          <p className="text-xs text-red-800 mt-0.5">{overview.disclaimer}</p>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      {/* Search & Urgency Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-deep-sage/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search symptom (e.g. heartburn, headache, swelling)..."
            className="w-full rounded-xl border border-deep-sage/15 bg-white pl-10 pr-4 py-2 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {URGENCY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setUrgencyFilter(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                urgencyFilter === f.id
                  ? 'bg-deep-sage text-white'
                  : 'bg-white text-deep-sage/80 border border-deep-sage/15 hover:bg-soft-sage/50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Symptom Cards + Personal Visit Notes */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {overview.symptoms.length === 0 ? (
            <Card>
              <p className="text-sm text-deep-sage/70 text-center py-4">
                No matching symptom guides found. Try clearing your search filter.
              </p>
            </Card>
          ) : (
            overview.symptoms.map((card) => {
              const badge = URGENCY_BADGE[card.urgency] || URGENCY_BADGE.self_care;
              return (
                <Card key={card.key} className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.classes}`}
                      >
                        {card.urgency === 'urgent_emergency' && (
                          <AlertTriangle className="h-3 w-3" />
                        )}
                        {badge.label}
                      </span>
                      <h2 className="font-serif text-lg font-semibold text-deep-sage">
                        {card.title}
                      </h2>
                    </div>

                    <Button
                      size="sm"
                      variant="soft"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      isLoading={loggingKey === card.key}
                      onClick={() => handleLogSymptom(card)}
                    >
                      Note for Visit
                    </Button>
                  </div>

                  <p className="text-sm text-deep-sage/85">{card.summary}</p>

                  <div className="rounded-xl bg-soft-sage/30 p-3.5 space-y-1.5">
                    <p className="text-xs font-semibold text-deep-sage flex items-center gap-1.5">
                      <HeartHandshake className="h-3.5 w-3.5" />
                      What Can Help
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-deep-sage/85">
                      {card.what_helps.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl bg-warm-cream/65 border border-warm-rose/30 px-3.5 py-2.5 text-xs text-deep-sage flex items-start gap-2">
                    <PhoneCall className="h-4 w-4 shrink-0 mt-0.5 text-deep-sage" />
                    <p>
                      <span className="font-semibold">When to call your doctor: </span>
                      {card.when_to_call_doctor}
                    </p>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {/* Right: Personal Visit Notes */}
        <div className="lg:col-span-4">
          <Card className="sticky top-6">
            <h2 className="font-serif text-lg font-semibold text-deep-sage mb-3">
              Notes for Next Doctor Visit
            </h2>
            {overview.recent_logs.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                Tap “Note for Visit” on any symptom card to keep a helpful list for your next checkup.
              </p>
            ) : (
              <div className="space-y-2.5">
                {overview.recent_logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-deep-sage/10 bg-warm-cream/35 px-3 py-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-deep-sage truncate">
                        {log.symptom_title}
                      </p>
                      <p className="text-xs text-deep-sage/65 capitalize">
                        {log.severity} • {new Date(log.logged_at).toLocaleDateString()}
                      </p>
                      {log.notes && (
                        <p className="text-xs text-deep-sage/80 mt-1">{log.notes}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="rounded-lg p-1 text-deep-sage/45 hover:bg-red-50 hover:text-red-600 transition shrink-0"
                      aria-label="Delete symptom note"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
