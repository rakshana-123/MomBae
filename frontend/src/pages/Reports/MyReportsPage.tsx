import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lock,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { reportsApi } from '../../services/api';
import type { ExtractedMetricItem, MedicalReport } from '../../types/report';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { AlertBanner } from '../../components/common/AlertBanner';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';

const REPORT_TYPES = [
  { id: 'blood_test', label: 'Blood Test (CBC / Iron / Thyroid)' },
  { id: 'glucose_screen', label: 'Glucose / Sugar Screen' },
  { id: 'ultrasound', label: 'Ultrasound Summary' },
  { id: 'urine_test', label: 'Urine Culture / Routine' },
  { id: 'other', label: 'Other Lab Report' },
];

const METRIC_PRESETS = [
  { key: 'hemoglobin', label: 'Hemoglobin (Hb)', unit: 'g/dL' },
  { key: 'fasting_glucose', label: 'Fasting Blood Glucose', unit: 'mg/dL' },
  { key: 'platelets', label: 'Platelet Count', unit: 'x10³/µL' },
  { key: 'tsh', label: 'Thyroid Stimulating Hormone (TSH)', unit: 'mIU/L' },
  { key: 'blood_pressure', label: 'Blood Pressure', unit: 'mmHg' },
];

export const MyReportsPage: React.FC = () => {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<MedicalReport | null>(null);
  const [editableMetrics, setEditableMetrics] = useState<ExtractedMetricItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Upload form
  const [title, setTitle] = useState('');
  const [reportType, setReportType] = useState('blood_test');
  const [reportDate, setReportDate] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [file, setFile] = useState<File | null>(null);

  const selectReport = useCallback((report: MedicalReport | null) => {
    setSelectedReport(report);
    setEditableMetrics(report ? report.extracted_metrics.map((m) => ({ ...m })) : []);
  }, []);

  const loadReports = useCallback(async () => {
    try {
      setError(null);
      const data = await reportsApi.list();
      setReports(data);
      if (data.length > 0) {
        selectReport(data[0]);
      } else {
        selectReport(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, [selectReport]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (!file && !pastedText.trim()) {
      setError('Please select a report file or paste your lab report text.');
      return;
    }

    setUploading(true);
    setError(null);
    setStatusMessage(null);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('report_type', reportType);
      if (reportDate) formData.append('report_date', reportDate);
      if (pastedText.trim()) formData.append('pasted_text', pastedText.trim());
      if (file) formData.append('file', file);

      const created = await reportsApi.upload(formData);
      setReports((prev) => [created, ...prev]);
      selectReport(created);
      setTitle('');
      setReportDate('');
      setPastedText('');
      setFile(null);
      setStatusMessage('Report uploaded and analyzed. Please verify the extracted values below.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload report.');
    } finally {
      setUploading(false);
    }
  };

  const handleMetricChange = (index: number, value: string) => {
    setEditableMetrics((prev) =>
      prev.map((m, i) => (i === index ? { ...m, value } : m))
    );
  };

  const handleAddPresetMetric = (presetKey: string) => {
    const preset = METRIC_PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    setEditableMetrics((prev) => [
      ...prev,
      {
        key: preset.key,
        label: preset.label,
        value: '',
        unit: preset.unit,
        reference_range: '',
        status: 'normal',
        explanation: '',
      },
    ]);
  };

  const handleVerify = async () => {
    if (!selectedReport) return;
    const validMetrics = editableMetrics.filter((m) => m.value.trim() !== '');
    setVerifying(true);
    setError(null);
    try {
      const updated = await reportsApi.verify(selectedReport.id, {
        is_verified: true,
        extracted_metrics: validMetrics,
      });
      setReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      selectReport(updated);
      setStatusMessage('Report values verified and explanations updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify report.');
    } finally {
      setVerifying(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await reportsApi.delete(id);
      const remaining = reports.filter((r) => r.id !== id);
      setReports(remaining);
      selectReport(remaining[0] || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete report.');
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading your private reports..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-deep-sage">
            My Reports
          </h1>
          <p className="text-sm text-deep-sage/75 mt-1">
            Upload or paste lab results to verify extracted values and read calm, plain-language explanations.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl bg-soft-sage/60 px-3.5 py-2 text-xs font-medium text-deep-sage self-start">
          <Lock className="h-3.5 w-3.5" />
          <span>Private to You • Never shared in Family Journey</span>
        </div>
      </div>

      {error && <AlertBanner type="error" message={error} />}
      {statusMessage && <AlertBanner type="success" message={statusMessage} />}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Upload Form & Report List */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage flex items-center gap-2 mb-4">
              <Upload className="h-5 w-5 text-warm-rose" />
              <span>Add a Medical Report</span>
            </h2>

            <form onSubmit={handleUpload} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Report Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 24-Week CBC & Glucose Report"
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-sm text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Type
                  </label>
                  <select
                    value={reportType}
                    onChange={(e) => setReportType(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  >
                    {REPORT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-deep-sage mb-1">
                    Report Date
                  </label>
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="w-full rounded-xl border border-deep-sage/20 bg-white px-2.5 py-2 text-xs text-deep-sage"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Upload File (PDF, TXT, or Image — optional if pasting)
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt,.csv,.png,.jpg,.jpeg"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-deep-sage file:mr-3 file:rounded-lg file:border-0 file:bg-soft-sage file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-deep-sage hover:file:bg-soft-sage/80"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-deep-sage mb-1">
                  Or Paste Report Text / Key Readings
                </label>
                <textarea
                  rows={3}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Example:&#10;Hemoglobin: 11.4 g/dL&#10;Fasting Blood Glucose: 86 mg/dL&#10;Blood Pressure: 118/76 mmHg"
                  className="w-full rounded-xl border border-deep-sage/20 bg-white px-3 py-2 text-xs text-deep-sage focus:outline-none focus:ring-2 focus:ring-deep-sage/30"
                />
              </div>

              <Button type="submit" isLoading={uploading} className="w-full">
                Analyze &amp; Save Report
              </Button>
            </form>
          </Card>

          {/* Saved Reports List */}
          <Card>
            <h2 className="font-serif text-lg font-semibold text-deep-sage mb-3">
              Saved Reports ({reports.length})
            </h2>
            {reports.length === 0 ? (
              <p className="text-sm text-deep-sage/65">
                No reports uploaded yet. Add your first lab report above.
              </p>
            ) : (
              <div className="space-y-2">
                {reports.map((rep) => {
                  const isSelected = selectedReport?.id === rep.id;
                  return (
                    <div
                      key={rep.id}
                      onClick={() => selectReport(rep)}
                      className={`cursor-pointer rounded-xl border p-3 transition flex items-start justify-between gap-2 ${
                        isSelected
                          ? 'bg-warm-cream/65 border-deep-sage/35'
                          : 'bg-white border-deep-sage/10 hover:bg-soft-sage/25'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-deep-sage truncate">
                          {rep.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]">
                          <span
                            className={`rounded-full px-2 py-0.5 font-medium ${
                              rep.safety_level === 'urgent_consult'
                                ? 'bg-red-100 text-red-800'
                                : rep.safety_level === 'review_soon'
                                ? 'bg-warm-cream text-deep-sage border border-warm-rose/50'
                                : 'bg-soft-sage text-deep-sage'
                            }`}
                          >
                            {rep.safety_level.replace('_', ' ')}
                          </span>
                          {rep.is_verified && (
                            <span className="inline-flex items-center gap-0.5 text-deep-sage/75">
                              <CheckCircle2 className="h-3 w-3" /> Verified
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(rep.id);
                        }}
                        className="rounded-lg p-1 text-deep-sage/45 hover:bg-red-50 hover:text-red-600"
                        aria-label="Delete report"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: Report Inspector, Verification & Explanations */}
        <div className="lg:col-span-7">
          {!selectedReport ? (
            <Card className="text-center py-12">
              <FileText className="h-10 w-10 text-deep-sage/35 mx-auto mb-3" />
              <p className="font-serif text-lg text-deep-sage">Select or upload a report</p>
              <p className="text-sm text-deep-sage/65 mt-1">
                Extracted values, safety checks, and plain-language explanations will appear here.
              </p>
            </Card>
          ) : (
            <div className="space-y-5">
              {/* Safety Escalation Banner */}
              {selectedReport.safety_level === 'urgent_consult' ? (
                <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-900">
                  <ShieldAlert className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Prompt Medical Review Recommended</p>
                    <p className="text-xs text-red-800 mt-1">
                      {selectedReport.plain_language_summary}
                    </p>
                  </div>
                </div>
              ) : selectedReport.safety_level === 'review_soon' ? (
                <div className="rounded-2xl bg-warm-cream/85 border border-warm-rose/50 p-4 flex items-start gap-3 text-deep-sage">
                  <AlertTriangle className="h-5 w-5 text-deep-sage shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Discuss at Your Next Prenatal Visit</p>
                    <p className="text-xs text-deep-sage/85 mt-1">
                      {selectedReport.plain_language_summary}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-soft-sage/55 border border-deep-sage/15 p-4 flex items-start gap-3 text-deep-sage">
                  <Sparkles className="h-5 w-5 text-deep-sage shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold">Reassuring Summary</p>
                    <p className="text-xs text-deep-sage/85 mt-1">
                      {selectedReport.plain_language_summary}
                    </p>
                  </div>
                </div>
              )}

              {/* Data Verification Card */}
              <Card>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-serif text-lg font-semibold text-deep-sage">
                      {selectedReport.title}
                    </h2>
                    <p className="text-xs text-deep-sage/65">
                      Confirm or edit extracted numbers so they match your printed report.
                    </p>
                  </div>
                  <Button
                    size="sm"
                    isLoading={verifying}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                    onClick={handleVerify}
                  >
                    {selectedReport.is_verified ? 'Update Verified Values' : 'Verify & Confirm'}
                  </Button>
                </div>

                {editableMetrics.length === 0 ? (
                  <p className="text-sm text-deep-sage/70 mb-3">
                    No metrics were auto-detected. Add a metric below to get a plain-language explanation:
                  </p>
                ) : (
                  <div className="space-y-3 mb-4">
                    {editableMetrics.map((m, idx) => (
                      <div
                        key={`${m.key}-${idx}`}
                        className="rounded-xl border border-deep-sage/10 bg-warm-cream/25 p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-deep-sage">
                            {m.label}
                          </span>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={m.value}
                              onChange={(e) => handleMetricChange(idx, e.target.value)}
                              className="w-24 rounded-lg border border-deep-sage/20 bg-white px-2.5 py-1 text-sm font-medium text-deep-sage"
                            />
                            <span className="text-xs text-deep-sage/70">{m.unit}</span>
                          </div>
                        </div>
                        {m.reference_range && (
                          <p className="text-[11px] text-deep-sage/65">
                            Typical pregnancy reference: {m.reference_range}
                          </p>
                        )}
                        {m.explanation && (
                          <p className="text-xs text-deep-sage/85 leading-relaxed">
                            {m.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-deep-sage/10">
                  <span className="text-xs text-deep-sage/70">Add reading:</span>
                  {METRIC_PRESETS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => handleAddPresetMetric(p.key)}
                      className="inline-flex items-center gap-1 rounded-full bg-soft-sage/50 px-2.5 py-1 text-xs font-medium text-deep-sage hover:bg-soft-sage"
                    >
                      <Plus className="h-3 w-3" />
                      {p.label.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </Card>

              {/* Questions for Doctor */}
              <Card className="bg-warm-cream/40 border-warm-rose/30">
                <h3 className="font-serif text-base font-semibold text-deep-sage mb-2">
                  Helpful Questions for Your Doctor
                </h3>
                <ul className="list-disc list-inside space-y-1.5 text-sm text-deep-sage/85">
                  {selectedReport.doctor_questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
