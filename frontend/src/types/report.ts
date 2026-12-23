export interface ExtractedMetricItem {
  key: string;
  label: string;
  value: string;
  unit: string;
  reference_range: string;
  status: 'normal' | 'attention' | 'urgent' | string;
  explanation: string;
}

export interface MedicalReport {
  id: number;
  title: string;
  report_type: string;
  report_date: string | null;
  file_name: string;
  file_mime: string;
  file_size_bytes: number;
  raw_extracted_text: string;
  extracted_metrics: ExtractedMetricItem[];
  is_verified: boolean;
  safety_level: 'normal' | 'review_soon' | 'urgent_consult' | string;
  plain_language_summary: string;
  doctor_questions: string[];
  created_at: string;
  updated_at: string;
}
