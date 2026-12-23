export type MovementType = 'kick' | 'flutter' | 'roll' | 'stretch' | 'hiccup';
export type MovementIntensity = 'gentle' | 'moderate' | 'strong';

export interface BabyMovementEntry {
  id: number;
  pregnancy_week: number;
  movement_date: string;
  movement_time: string;
  movement_type: MovementType;
  intensity: MovementIntensity;
  kick_count: number;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyMovementSummary {
  date: string;
  total_kicks: number;
  entry_count: number;
  types_breakdown: Record<string, number>;
}

export interface MovementStats {
  total_entries: number;
  total_kicks: number;
  today_kicks: number;
  average_daily_kicks: number;
  active_days: number;
  most_common_type: string | null;
  most_active_period: string | null;
}

export interface BabyMovementOverview {
  current_week: number;
  baby_nickname: string;
  stats: MovementStats;
  daily_series: DailyMovementSummary[];
  calendar_days: DailyMovementSummary[];
  entries: BabyMovementEntry[];
  educational_note: string;
}
