export interface UserPublic {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  is_active: boolean;
  onboarding_completed: boolean;
  created_at: string;
}

export interface PregnancyTimeline {
  lmp_date?: string | null;
  estimated_due_date?: string | null;
  current_week: number;
  current_day_in_week: number;
  trimester: number;
  days_elapsed: number;
  days_remaining: number;
  progress_percent: number;
}

export interface PregnancyProfile {
  id: number;
  user_id: number;
  last_menstrual_period?: string | null;
  pregnancy_start_date?: string | null;
  estimated_due_date?: string | null;
  baby_nickname?: string | null;
  first_pregnancy?: 'yes' | 'no' | 'prefer_not_to_say' | null;
  healthcare_provider?: string | null;
  notes?: string | null;
  timeline: PregnancyTimeline;
  updated_at: string;
}

export interface UserPreferences {
  id: number;
  user_id: number;
  language: string;
  dietary_preference: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'eggetarian';
  food_allergies: string[];
  food_dislikes: string[];
  regional_preference?: string | null;
  voice_style: string;
  voice_speed: 'slow' | 'normal' | 'gentle_fast';
  quiet_hours_start: string;
  quiet_hours_end: string;
  in_app_notifications: boolean;
  browser_notifications: boolean;
  updated_at: string;
}

export interface FullProfile {
  id: number;
  email: string;
  full_name: string;
  phone?: string | null;
  onboarding_completed: boolean;
  pregnancy_profile?: PregnancyProfile | null;
  preferences: UserPreferences;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  user: UserPublic;
}
