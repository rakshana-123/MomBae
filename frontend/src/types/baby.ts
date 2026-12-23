export interface DashboardPregnancyOverview {
  current_week: number;
  current_day_in_week: number;
  trimester: number;
  estimated_due_date?: string | null;
  days_remaining: number;
  progress_percent: number;
  baby_nickname?: string | null;
  onboarding_completed: boolean;
}

export interface DashboardBabyOverview {
  week: number;
  size_comparison: string;
  length_cm?: number | null;
  weight_g?: number | null;
  summary: string;
  milestones: string[];
  educational_notice: string;
}

export interface DashboardDailyCompanion {
  daily_baby_message: string;
  daily_tip: string;
  voice_disclaimer: string;
}

export interface DashboardQuickInfo {
  upcoming_appointments_count: number;
  todays_reminders_count: number;
  recent_movements_count: number;
  recent_reports_count: number;
  nutrition_tip: string;
}

export interface DashboardResponse {
  mother_name: string;
  pregnancy_overview: DashboardPregnancyOverview;
  baby_overview: DashboardBabyOverview;
  daily_companion: DashboardDailyCompanion;
  quick_info: DashboardQuickInfo;
}

export interface BabyWeekSummary {
  week: number;
  trimester: number;
  size_comparison: string;
  length_cm?: number | null;
  weight_g?: number | null;
  is_favorite: boolean;
}

export interface BabyWeekDetail extends BabyWeekSummary {
  summary: string;
  brain_development: string;
  heart_development: string;
  lung_development: string;
  limb_development: string;
  organ_development: string;
  milestones: string[];
  mother_changes: string;
  mother_care_tips: string;
  daily_baby_note: string;
  educational_notice: string;
}

export interface MilestoneJournalEntry {
  id: number;
  week: number;
  title: string;
  note: string;
  created_at: string;
  updated_at: string;
}
