import React, { useCallback, useEffect, useState } from 'react';
import {
  Eye,
  Heart,
  Lock,
  MessageSquareHeart,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { familyApi } from '../../services/api';
import type {
  FamilyJourneyOverview,
  FamilyShareMember,
  SharedFamilyView,
} from '../../types/familyAppointments';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

export const FamilyJourneyPage: React.FC = () => {
  const [overview, setOverview] = useState<FamilyJourneyOverview | null>(null);
  const [preview, setPreview] = useState<SharedFamilyView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add member form
  const [memberName, setMemberName] = useState('');
  const [relationship, setRelationship] = useState('Partner');
  const [email, setEmail] = useState('');
  const [canWeek, setCanWeek] = useState(true);
  const [canMilestones, setCanMilestones] = useState(true);
  const [canMovements, setCanMovements] = useState(false);
  const [savingMember, setSavingMember] = useState(false);

  // Add note form
  const [noteAuthor, setNoteAuthor] = useState('');
  const [noteRel, setNoteRel] = useState('Partner');
  const [noteMsg, setNoteMsg] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await familyApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Family Journey.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    setSavingMember(true);
    setError(null);
    try {
      const created = await familyApi.addMember({
        member_name: memberName.trim(),
        relationship: relationship.trim(),
        email: email.trim() || null,
        can_view_week_progress: canWeek,
        can_view_milestones: canMilestones,
        can_view_movement_summary: canMovements,
      });
      setOverview((prev) =>
        prev ? { ...prev, members: [created, ...prev.members] } : prev
      );
      setMemberName('');
      setEmail('');
      setStatusMessage(`Added ${created.member_name} to your Family Journey.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add family member.');
    } finally {
      setSavingMember(false);
    }
  };

  const handleTogglePerm = async (
    member: FamilyShareMember,
    field: 'can_view_week_progress' | 'can_view_milestones' | 'can_view_movement_summary' | 'is_active'
  ) => {
    try {
      const updated = await familyApi.updateMember(member.id, {
        [field]: !member[field],
      });
      setOverview((prev) =>
        prev
          ? { ...prev, members: prev.members.map((m) => (m.id === updated.id ? updated : m)) }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update permissions.');
    }
  };

  const handleRemoveMember = async (id: number) => {
    try {
      await familyApi.removeMember(id);
      setOverview((prev) =>
        prev ? { ...prev, members: prev.members.filter((m) => m.id !== id) } : prev
      );
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove member.');
    }
  };

  const handlePreviewShared = async (token: string) => {
    try {
      setError(null);
      const data = await familyApi.previewShared(token);
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load shared preview.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteAuthor.trim() || !noteMsg.trim()) return;
    setSavingNote(true);
    setError(null);
    try {
      const created = await familyApi.addNote({
        author_name: noteAuthor.trim(),
        relationship: noteRel.trim(),
        message: noteMsg.trim(),
      });
      setOverview((prev) =>
        prev ? { ...prev, support_notes: [created, ...prev.support_notes] } : prev
      );
      setNoteAuthor('');
      setNoteMsg('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id: number) => {
    try {
      await familyApi.deleteNote(id);
      setOverview((prev) =>
        prev ? { ...prev, support_notes: prev.support_notes.filter((n) => n.id !== id) } : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading Family Journey..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Family Journey unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Family Journey
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Share selected pregnancy milestones for {overview.baby_nickname} (Week {overview.current_week}) with loved ones on your own terms.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl bg-soft-sage/65 px-3.5 py-2 text-xs font-medium text-deep-sage self-start">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>Medical reports remain 100% private</span>
        </div>
      </div>

      <AlertBanner type="info" message={overview.privacy_assurance} />
      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Add Member + Member Permissions */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <UserPlus className="h-5 w-5 text-warm-rose" />
              <span>Invite a Family Member</span>
            </h2>

            <form onSubmit={handleAddMember} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g. Arjun"
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Relationship
                  </label>
                  <input
                    type="text"
                    required
                    value={relationship}
                    onChange={(e) => setRelationship(e.target.value)}
                    placeholder="Partner, Mother..."
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="family@example.com"
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-deep-sage cursor-pointer">
                  <input
                    type="checkbox"
                    checked={canWeek}
                    onChange={(e) => setCanWeek(e.target.checked)}
                    className="rounded accent-deep-sage"
                  />
                  Weekly Baby Growth
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-deep-sage cursor-pointer">
                  <input
                    type="checkbox"
                    checked={canMilestones}
                    onChange={(e) => setCanMilestones(e.target.checked)}
                    className="rounded accent-deep-sage"
                  />
                  Milestone Journal
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-deep-sage cursor-pointer">
                  <input
                    type="checkbox"
                    checked={canMovements}
                    onChange={(e) => setCanMovements(e.target.checked)}
                    className="rounded accent-deep-sage"
                  />
                  Movement Summary
                </label>
              </div>

              <Button type="submit" isLoading={savingMember}>
                Create Sharing Access
              </Button>
            </form>
          </Card>

          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-baby-blue" />
              <span>Sharing Circle ({overview.members.length})</span>
            </h2>

            {overview.members.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                You haven’t shared your journey with anyone yet. Add a loved one above when you feel ready.
              </p>
            ) : (
              <div className="space-y-3">
                {overview.members.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-deep-sage/10 bg-warm-cream/30 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-deep-sage">
                          {m.member_name}{' '}
                          <span className="text-xs font-normal text-deep-sage/65">
                            • {m.relationship}
                          </span>
                        </p>
                        <p className="text-[11px] text-deep-sage/60">
                          {m.is_active ? 'Access Active' : 'Paused'}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {m.is_active && (
                          <Button
                            size="sm"
                            variant="soft"
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => handlePreviewShared(m.share_token)}
                          >
                            Preview
                          </Button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTogglePerm(m, 'is_active')}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                            m.is_active
                              ? 'bg-deep-sage text-white'
                              : 'bg-deep-sage/10 text-deep-sage/70'
                          }`}
                        >
                          {m.is_active ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.id)}
                          className="rounded-lg p-1.5 text-deep-sage/45 hover:bg-red-50 hover:text-red-600"
                          aria-label="Revoke access"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['can_view_week_progress', 'Week & Size'],
                          ['can_view_milestones', 'Milestones'],
                          ['can_view_movement_summary', 'Movements'],
                        ] as const
                      ).map(([field, label]) => (
                        <button
                          key={field}
                          type="button"
                          onClick={() => handleTogglePerm(m, field)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-medium border transition ${
                            m[field]
                              ? 'bg-soft-sage text-deep-sage border-deep-sage/25'
                              : 'bg-white text-deep-sage/50 border-deep-sage/10'
                          }`}
                        >
                          {m[field] ? '✓ ' : ''}
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {preview && (
            <Card className="bg-gradient-to-br from-warm-cream/60 to-soft-sage/40 border-warm-rose/40 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-deep-sage">
                  Family View Preview
                </h3>
                <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>
                  Close
                </Button>
              </div>
              <p className="text-sm text-deep-sage">
                <strong>{preview.mother_first_name}</strong> &amp;{' '}
                <strong>{preview.baby_nickname}</strong>
                {preview.current_week
                  ? ` — Week ${preview.current_week} (Trimester ${preview.trimester}) • Size of a ${preview.size_comparison || 'growing miracle'}`
                  : ''}
              </p>
              {preview.recent_movement_count !== null && (
                <p className="text-xs text-deep-sage/80">
                  Logged baby movements: {preview.recent_movement_count}
                </p>
              )}
              <p className="text-[11px] text-deep-sage/65 italic">{preview.privacy_note}</p>
            </Card>
          )}
        </div>

        {/* Right: Supportive Family Notes */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <MessageSquareHeart className="h-5 w-5 text-warm-rose" />
              <span>Supportive Family Wall</span>
            </h2>

            <form onSubmit={handleAddNote} className="space-y-2.5 mb-5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={noteAuthor}
                  onChange={(e) => setNoteAuthor(e.target.value)}
                  placeholder="From (e.g. Mom)"
                  className="rounded-xl border border-deep-sage/20 bg-white px-3 py-1.5 text-xs text-deep-sage"
                />
                <input
                  type="text"
                  required
                  value={noteRel}
                  onChange={(e) => setNoteRel(e.target.value)}
                  placeholder="Relationship"
                  className="rounded-xl border border-deep-sage/20 bg-white px-3 py-1.5 text-xs text-deep-sage"
                />
              </div>
              <textarea
                rows={2}
                required
                value={noteMsg}
                onChange={(e) => setNoteMsg(e.target.value)}
                placeholder="Write a loving blessing or encouragement note..."
                className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage"
              />
              <Button type="submit" size="sm" isLoading={savingNote}>
                Post Note
              </Button>
            </form>

            {overview.support_notes.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                No family notes yet. Save loving wishes from your partner or family here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {overview.support_notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl bg-warm-cream/55 border border-warm-rose/30 p-3 flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-deep-sage flex items-center gap-1">
                        <Heart className="h-3 w-3 text-warm-rose fill-warm-rose" />
                        {n.author_name} ({n.relationship})
                      </p>
                      <p className="text-sm text-deep-sage/90 mt-1">{n.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      className="rounded-lg p-1 text-deep-sage/45 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete note"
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
