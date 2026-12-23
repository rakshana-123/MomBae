export interface NutritionCard {
  id: string;
  title: string;
  region: string;
  key_nutrients: string[];
  dietary_tags: string[];
  allergens: string[];
  trimesters: number[];
  benefit: string;
  tip: string;
}

export interface YogaPoseCard {
  id: string;
  name: string;
  trimesters: number[];
  duration: string;
  benefit: string;
  steps: string[];
  caution: string;
}

export interface BreathingExerciseCard {
  id: string;
  title: string;
  pattern: string;
  inhale_sec: number;
  hold_sec: number;
  exhale_sec: number;
  description: string;
}

export interface WellnessCheckin {
  id: number;
  checkin_date: string;
  mood: 'calm' | 'happy' | 'tired' | 'anxious' | 'grateful' | string;
  energy_level: number;
  water_glasses: number;
  yoga_completed: boolean;
  breathing_completed: boolean;
  reflection_note: string | null;
  updated_at: string;
}

export interface CareWellnessOverview {
  trimester: number;
  current_week: number;
  dietary_preference: string;
  food_allergies: string[];
  nutrition_cards: NutritionCard[];
  yoga_poses: YogaPoseCard[];
  breathing_exercises: BreathingExerciseCard[];
  affirmations: string[];
  today_checkin: WellnessCheckin | null;
  recent_checkins: WellnessCheckin[];
}

export interface SymptomGuideCard {
  key: string;
  title: string;
  urgency: 'self_care' | 'call_doctor' | 'urgent_emergency' | string;
  trimesters: number[];
  summary: string;
  what_helps: string[];
  when_to_call_doctor: string;
}

export interface SymptomLog {
  id: number;
  symptom_key: string;
  symptom_title: string;
  severity: 'mild' | 'moderate' | 'urgent' | string;
  notes: string | null;
  logged_at: string;
}

export interface WhatShouldIDoOverview {
  trimester: number;
  current_week: int_or_num;
  disclaimer: string;
  symptoms: SymptomGuideCard[];
  recent_logs: SymptomLog[];
}

type int_or_num = number;
