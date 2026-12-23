export interface BabyVoiceMessage {
  id: number;
  category: string;
  title: string;
  message_text: string;
  personalized_text: string;
  voice_mood: 'happy' | 'calm' | 'excited' | string;
}

export interface BabyVoiceHistoryItem {
  id: number;
  message_id: number | null;
  category: string;
  message_text: string;
  status: 'played' | 'completed' | 'snoozed' | string;
  played_at: string;
}

export interface ReminderSchedule {
  id: number;
  category: string;
  label: string;
  scheduled_time: string;
  frequency: 'daily' | 'weekdays' | 'twice_daily' | string;
  is_enabled: boolean;
  snoozed_until: string | null;
  last_completed_at: string | null;
  is_due_now: boolean;
  created_at: string;
  updated_at: string;
}

export interface BabyVoiceOverview {
  mother_name: string;
  baby_nickname: string;
  current_week: number;
  voice_style: string;
  voice_speed: string;
  quiet_hours_start: string;
  quiet_hours_end: string;
  is_quiet_hours: boolean;
  featured_message: BabyVoiceMessage;
  messages: BabyVoiceMessage[];
  reminders: ReminderSchedule[];
  due_reminders: ReminderSchedule[];
  history: BabyVoiceHistoryItem[];
}
