export interface FamilyShareMember {
  id: number;
  member_name: string;
  relationship: string;
  email: string | null;
  share_token: string;
  can_view_week_progress: boolean;
  can_view_milestones: boolean;
  can_view_movement_summary: boolean;
  is_active: boolean;
  created_at: string;
}

export interface FamilySupportNote {
  id: number;
  author_name: string;
  relationship: string;
  message: string;
  created_at: string;
}

export interface FamilyJourneyOverview {
  baby_nickname: string;
  current_week: number;
  members: FamilyShareMember[];
  support_notes: FamilySupportNote[];
  privacy_assurance: string;
}

export interface SharedFamilyView {
  mother_first_name: string;
  baby_nickname: string;
  current_week: number | null;
  trimester: number | null;
  size_comparison: string | null;
  milestones: Array<{
    week: number;
    title: string;
    note: string;
    created_at: string;
  }>;
  recent_movement_count: number | null;
  support_notes: FamilySupportNote[];
  privacy_note: string;
}

export interface PrenatalAppointment {
  id: number;
  title: string;
  doctor_name: string | null;
  clinic_location: string | null;
  appointment_date: string;
  appointment_time: string;
  appointment_type: string;
  status: 'upcoming' | 'completed' | 'cancelled' | string;
  questions_to_ask: string | null;
  visit_summary: string | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentsOverview {
  upcoming: PrenatalAppointment[];
  history: PrenatalAppointment[];
  quiet_hours_start: string;
  quiet_hours_end: string;
  active_reminder_count: number;
}
