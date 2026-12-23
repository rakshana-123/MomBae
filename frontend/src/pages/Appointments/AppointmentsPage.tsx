import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MapPin,
  Moon,
  Plus,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { appointmentsApi } from '../../services/api';
import type { AppointmentsOverview, PrenatalAppointment } from '../../types/familyAppointments';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const APPT_TYPES = [
  { id: 'routine_checkup', label: 'Routine Checkup' },
  { id: 'ultrasound', label: 'Ultrasound Scan' },
  { id: 'lab_work', label: 'Lab / Blood Work' },
  { id: 'specialist', label: 'Specialist Visit' },
  { id: 'other', label: 'Other Visit' },
];

export const AppointmentsPage: React.FC = () => {
  const [overview, setOverview] = useState<AppointmentsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Add appointment form
  const [title, setTitle] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [clinicLocation, setClinicLocation] = useState('');
  const [apptDate, setApptDate] = useState('');
  const [apptTime, setApptTime] = useState('10:00');
  const [apptType, setApptType] = useState('routine_checkup');
  const [questions, setQuestions] = useState('');

  // Complete modal/inline summary
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [visitSummary, setVisitSummary] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await appointmentsApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load appointments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !apptDate) return;
    setSaving(true);
    setError(null);
    setStatusMessage(null);
    try {
      await appointmentsApi.create({
        title: title.trim(),
        doctor_name: doctorName.trim() || null,
        clinic_location: clinicLocation.trim() || null,
        appointment_date: apptDate,
        appointment_time: apptTime,
        appointment_type: apptType,
        questions_to_ask: questions.trim() || null,
      });
      setTitle('');
      setDoctorName('');
      setClinicLocation('');
      setApptDate('');
      setQuestions('');
      setStatusMessage('Prenatal appointment scheduled.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not schedule appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteVisit = async (appt: PrenatalAppointment) => {
    try {
      await appointmentsApi.update(appt.id, {
        status: 'completed',
        visit_summary: visitSummary.trim() || null,
      });
      setCompletingId(null);
      setVisitSummary('');
      setStatusMessage(`Marked "${appt.title}" as completed.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update appointment.');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await appointmentsApi.delete(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete appointment.');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading appointments & reminders..." />;
  }

  if (!overview) {
    return <AlertBanner type="error" message={error || 'Appointments unavailable.'} />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            Appointments &amp; Reminders
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Keep track of upcoming prenatal visits, questions for your doctor, and quiet-hours reminder settings.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-white border border-deep-sage/10 px-3.5 py-2 text-xs text-deep-sage self-start">
          <Moon className="h-4 w-4 text-baby-blue" />
          <span>
            Quiet Hours: {overview.quiet_hours_start} – {overview.quiet_hours_end} •{' '}
            {overview.active_reminder_count} active reminders
          </span>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Schedule New Appointment + Quick Links */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <Plus className="h-5 w-5 text-warm-rose" />
              <span>Schedule Prenatal Visit</span>
            </h2>

            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Appointment Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 24-Week Prenatal Checkup"
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">Time</label>
                  <input
                    type="time"
                    required
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Visit Type
                  </label>
                  <select
                    value={apptType}
                    onChange={(e) => setApptType(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  >
                    {APPT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Doctor Name
                  </label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="Dr. ..."
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Clinic / Hospital
                </label>
                <input
                  type="text"
                  value={clinicLocation}
                  onChange={(e) => setClinicLocation(e.target.value)}
                  placeholder="Optional clinic address"
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-xs text-deep-sage"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Questions to Ask Doctor
                </label>
                <textarea
                  rows={2}
                  value={questions}
                  onChange={(e) => setQuestions(e.target.value)}
                  placeholder="e.g. Ask about iron dosage and travel safety..."
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-xs text-deep-sage"
                />
              </div>

              <Button type="submit" isLoading={saving} className="w-full">
                Save Appointment
              </Button>
            </form>
          </Card>

          <Card className="bg-warm-cream/45 border-warm-rose/30 space-y-2.5">
            <h3 className="font-serif text-base font-semibold text-deep-sage">
              Daily Hydration &amp; Care Reminders
            </h3>
            <p className="text-xs text-deep-sage/80">
              You have <strong>{overview.active_reminder_count}</strong> active Baby Voice reminders.
              Customize reminder times in Baby Voice or adjust Quiet Hours in Settings.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                to="/baby-voice"
                className="rounded-xl bg-deep-sage px-3 py-1.5 text-xs font-medium text-white hover:bg-deep-sage/90"
              >
                Manage Reminders
              </Link>
              <Link
                to="/settings"
                className="rounded-xl bg-white border border-deep-sage/15 px-3 py-1.5 text-xs font-medium text-deep-sage hover:bg-soft-sage/40"
              >
                Quiet Hours Settings
              </Link>
            </div>
          </Card>
        </div>

        {/* Right: Upcoming & Past Visits */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <CalendarClock className="h-5 w-5 text-baby-blue" />
              <span>Upcoming Visits ({overview.upcoming.length})</span>
            </h2>

            {overview.upcoming.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                No upcoming prenatal appointments scheduled yet.
              </p>
            ) : (
              <div className="space-y-3">
                {overview.upcoming.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-xl border border-deep-sage/10 bg-soft-sage/25 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-deep-sage/65">
                          {appt.appointment_type.replace('_', ' ')}
                        </span>
                        <h3 className="font-semibold text-deep-sage text-base">{appt.title}</h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="soft"
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={() =>
                            setCompletingId(completingId === appt.id ? null : appt.id)
                          }
                        >
                          Complete
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDelete(appt.id)}
                          className="rounded-lg p-1.5 text-deep-sage/45 hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete appointment"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-deep-sage/75">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {appt.appointment_date} at {appt.appointment_time}
                      </span>
                      {appt.doctor_name && (
                        <span className="inline-flex items-center gap-1">
                          <Stethoscope className="h-3.5 w-3.5" />
                          {appt.doctor_name}
                        </span>
                      )}
                      {appt.clinic_location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {appt.clinic_location}
                        </span>
                      )}
                    </div>

                    {appt.questions_to_ask && (
                      <div className="rounded-lg bg-white/80 px-3 py-2 text-xs text-deep-sage/85">
                        <span className="font-semibold">Questions: </span>
                        {appt.questions_to_ask}
                      </div>
                    )}

                    {completingId === appt.id && (
                      <div className="rounded-xl bg-white p-3 border border-deep-sage/15 space-y-2">
                        <textarea
                          rows={2}
                          value={visitSummary}
                          onChange={(e) => setVisitSummary(e.target.value)}
                          placeholder="Optional visit summary (e.g. heartbeat heard, next scan date)..."
                          className="w-full rounded-lg border border-deep-sage/20 px-2.5 py-1.5 text-xs text-deep-sage"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setCompletingId(null)}
                          >
                            Cancel
                          </Button>
                          <Button size="sm" onClick={() => handleCompleteVisit(appt)}>
                            Save &amp; Mark Completed
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage mb-3">
              Past Visits ({overview.history.length})
            </h2>
            {overview.history.length === 0 ? (
              <p className="text-sm text-deep-sage/65">No past visits recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {overview.history.map((appt) => (
                  <div
                    key={appt.id}
                    className="rounded-xl border border-deep-sage/10 bg-white p-3.5 flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-deep-sage">{appt.title}</p>
                      <p className="text-xs text-deep-sage/65">
                        {appt.appointment_date} • {appt.status}
                        {appt.doctor_name ? ` • ${appt.doctor_name}` : ''}
                      </p>
                      {appt.visit_summary && (
                        <p className="text-xs text-deep-sage/85 mt-1">{appt.visit_summary}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(appt.id)}
                      className="rounded-lg p-1 text-deep-sage/45 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete past visit"
                    >
                      <Trash2 className="h-4 w-4" />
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
