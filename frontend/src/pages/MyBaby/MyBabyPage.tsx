import React, { useEffect, useState } from 'react';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Heart,
  HeartPulse,
  Share2,
  Sparkles,
  Trash2,
  Wind,
  Footprints,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { babyApi } from '../../services/api';
import type {
  BabyWeekDetail,
  BabyWeekSummary,
  MilestoneJournalEntry,
} from '../../types/baby';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { AlertBanner } from '../../components/common/AlertBanner';
import { BabyIllustration3D } from '../../components/common/BabyIllustration3D';

export const MyBabyPage: React.FC = () => {
  const { profile } = useAuth();
  const initialWeek = Math.min(
    40,
    Math.max(1, profile?.pregnancy_profile?.timeline.current_week || 1)
  );

  const [selectedWeek, setSelectedWeek] = useState<number>(initialWeek);
  const [weeksList, setWeeksList] = useState<BabyWeekSummary[]>([]);
  const [detail, setDetail] = useState<BabyWeekDetail | null>(null);
  const [journal, setJournal] = useState<MilestoneJournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [journalTitle, setJournalTitle] = useState('');
  const [journalNote, setJournalNote] = useState('');
  const [savingJournal, setSavingJournal] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const loadWeeksSummary = async () => {
    const list = await babyApi.listWeeks();
    setWeeksList(list);
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      babyApi.listWeeks(),
      babyApi.getWeekDetail(selectedWeek),
      babyApi.listJournal(selectedWeek),
    ])
      .then(([list, weekDetail, journalEntries]) => {
        if (!active) return;
        setWeeksList(list);
        setDetail(weekDetail);
        setJournal(journalEntries);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load week details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedWeek]);

  const toggleFavorite = async () => {
    if (!detail) return;
    try {
      if (detail.is_favorite) {
        await babyApi.removeFavorite(detail.week);
        setDetail({ ...detail, is_favorite: false });
      } else {
        await babyApi.addFavorite(detail.week);
        setDetail({ ...detail, is_favorite: true });
      }
      await loadWeeksSummary();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update favourite.');
    }
  };

  const handleAddJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalTitle.trim() || !journalNote.trim()) return;
    setSavingJournal(true);
    try {
      const created = await babyApi.createJournal({
        week: selectedWeek,
        title: journalTitle.trim(),
        note: journalNote.trim(),
      });
      setJournal([created, ...journal]);
      setJournalTitle('');
      setJournalNote('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save milestone note.');
    } finally {
      setSavingJournal(false);
    }
  };

  const handleDeleteJournal = async (id: number) => {
    try {
      await babyApi.deleteJournal(id);
      setJournal(journal.filter((j) => j.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  const handleShareMilestone = async () => {
    if (!detail) return;
    const text = `MomBae Week ${detail.week} (Trimester ${detail.trimester}): Baby is the size of a ${detail.size_comparison}! ${detail.summary}`;
    try {
      await navigator.clipboard.writeText(text);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch {
      setError('Could not copy milestone summary to clipboard.');
    }
  };

  if (loading && !detail) return <LoadingSpinner label="Loading baby development..." />;

  return (
    <div className="space-y-6">
      {/* Header & Week Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-deep-sage sm:text-3xl">My Baby</h1>
          <p className="text-sm text-deep-sage/75">
            Week-by-week educational development from Week 1 to Week 40.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="soft"
            size="sm"
            disabled={selectedWeek <= 1}
            onClick={() => setSelectedWeek((w) => Math.max(1, w - 1))}
            leftIcon={<ChevronLeft className="h-4 w-4" />}
          >
            Prev Week
          </Button>
          <span className="rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-deep-sage border border-deep-sage/10">
            Week {selectedWeek} / 40
          </span>
          <Button
            variant="soft"
            size="sm"
            disabled={selectedWeek >= 40}
            onClick={() => setSelectedWeek((w) => Math.min(40, w + 1))}
            rightIcon={<ChevronRight className="h-4 w-4" />}
          >
            Next Week
          </Button>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}

      {/* Horizontal 1-40 Timeline Selector */}
      <Card padding="sm">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(weeksList.length ? weeksList : Array.from({ length: 40 }, (_, i) => ({
            week: i + 1,
            trimester: i + 1 <= 12 ? 1 : i + 1 <= 27 ? 2 : 3,
            size_comparison: '',
            is_favorite: false,
          }))).map((w) => {
            const active = w.week === selectedWeek;
            return (
              <button
                key={w.week}
                type="button"
                onClick={() => setSelectedWeek(w.week)}
                className={`relative flex shrink-0 flex-col items-center rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-deep-sage text-white shadow-sm'
                    : 'bg-warm-cream/50 text-deep-sage hover:bg-soft-sage/60'
                }`}
              >
                <span>W{w.week}</span>
                {w.is_favorite && (
                  <Heart
                    className={`mt-0.5 h-3 w-3 ${
                      active ? 'fill-warm-rose text-warm-rose' : 'fill-warm-rose text-deep-sage'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </Card>

      {detail && (
        <>
          {/* Visual & Core Stats */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card padding="lg" className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-soft-sage px-3 py-1 text-xs font-semibold text-deep-sage">
                  Trimester {detail.trimester}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={detail.is_favorite ? 'secondary' : 'soft'}
                    onClick={toggleFavorite}
                    leftIcon={
                      <Heart
                        className={`h-4 w-4 ${detail.is_favorite ? 'fill-deep-sage' : ''}`}
                      />
                    }
                  >
                    {detail.is_favorite ? 'Saved' : 'Save Week'}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleShareMilestone}
                    leftIcon={<Share2 className="h-4 w-4" />}
                  >
                    {shareCopied ? 'Copied!' : 'Share'}
                  </Button>
                </div>
              </div>

              <BabyIllustration3D week={detail.week} sizeComparison={detail.size_comparison} />
            </Card>

            <Card padding="lg" className="space-y-5">
              <div>
                <h2 className="font-serif text-xl font-semibold text-deep-sage">
                  Week {detail.week}: Size of a {detail.size_comparison}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-deep-sage/85">{detail.summary}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-warm-cream/60 p-4">
                <div>
                  <p className="text-xs text-deep-sage/65">Approx. Length</p>
                  <p className="text-base font-semibold text-deep-sage">
                    {detail.length_cm ? `${detail.length_cm} cm` : 'Microscopic / Early'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-deep-sage/65">Approx. Weight</p>
                  <p className="text-base font-semibold text-deep-sage">
                    {detail.weight_g ? `${detail.weight_g} g` : 'Under 1 g'}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-deep-sage/70">
                  Developmental Milestones
                </h3>
                <ul className="space-y-1.5">
                  {detail.milestones.map((m) => (
                    <li key={m} className="flex items-center gap-2 text-sm text-deep-sage/85">
                      <Sparkles className="h-4 w-4 shrink-0 text-warm-rose" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>

          {/* Organ & System Development */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Card padding="md" className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Brain className="h-4 w-4 text-deep-sage" />
                <span>Brain Development</span>
              </div>
              <p className="text-sm text-deep-sage/80">{detail.brain_development}</p>
            </Card>

            <Card padding="md" className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <HeartPulse className="h-4 w-4 text-deep-sage" />
                <span>Heart Development</span>
              </div>
              <p className="text-sm text-deep-sage/80">{detail.heart_development}</p>
            </Card>

            <Card padding="md" className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Wind className="h-4 w-4 text-deep-sage" />
                <span>Lung Development</span>
              </div>
              <p className="text-sm text-deep-sage/80">{detail.lung_development}</p>
            </Card>

            <Card padding="md" className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Footprints className="h-4 w-4 text-deep-sage" />
                <span>Limb Development</span>
              </div>
              <p className="text-sm text-deep-sage/80">{detail.limb_development}</p>
            </Card>

            <Card padding="md" className="space-y-2 sm:col-span-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-deep-sage">
                <Sparkles className="h-4 w-4 text-deep-sage" />
                <span>Organ & Sensory Development</span>
              </div>
              <p className="text-sm text-deep-sage/80">{detail.organ_development}</p>
            </Card>
          </div>

          {/* Mother's Changes & Care */}
          <Card padding="lg" className="bg-soft-sage/35 space-y-3">
            <h2 className="font-serif text-lg font-semibold text-deep-sage">
              Mother’s Body Changes & Weekly Care
            </h2>
            <p className="text-sm text-deep-sage/85">
              <strong>Common Changes: </strong>
              {detail.mother_changes}
            </p>
            <p className="text-sm text-deep-sage/85">
              <strong>Gentle Care Information: </strong>
              {detail.mother_care_tips}
            </p>
          </Card>

          {/* Weekly Milestone Journal */}
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-deep-sage" />
              <h2 className="font-serif text-lg font-semibold text-deep-sage">
                Week {selectedWeek} Milestone Journal
              </h2>
            </div>

            <form onSubmit={handleAddJournal} className="space-y-3 rounded-2xl bg-warm-cream/50 p-4">
              <Input
                label="Memory Title"
                placeholder="e.g., First ultrasound heartbeat, Felt a tiny flutter"
                value={journalTitle}
                onChange={(e) => setJournalTitle(e.target.value)}
                required
              />
              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-deep-sage">Personal Note</label>
                <textarea
                  rows={3}
                  value={journalNote}
                  onChange={(e) => setJournalNote(e.target.value)}
                  placeholder="Write a memory for yourself or your baby..."
                  className="w-full rounded-xl border border-deep-sage/15 bg-white px-3.5 py-2.5 text-sm text-deep-sage focus:border-deep-sage/50 focus:outline-none focus:ring-2 focus:ring-soft-sage"
                  required
                />
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" isLoading={savingJournal}>
                  Save Milestone Memory
                </Button>
              </div>
            </form>

            {journal.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                No journal memories recorded for Week {selectedWeek} yet.
              </p>
            ) : (
              <div className="space-y-3">
                {journal.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-deep-sage/10 bg-white p-4"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-deep-sage">{entry.title}</h3>
                      <p className="mt-1 text-sm text-deep-sage/80">{entry.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteJournal(entry.id)}
                      className="rounded-lg p-1.5 text-deep-sage/50 hover:bg-red-50 hover:text-red-600 transition"
                      aria-label="Delete journal entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <p className="text-xs text-deep-sage/65 text-center">{detail.educational_notice}</p>
        </>
      )}
    </div>
  );
};
