import type {
  AuthTokenResponse,
  FullProfile,
  PregnancyProfile,
  UserPreferences,
} from '../types/auth';
import type {
  BabyWeekDetail,
  BabyWeekSummary,
  DashboardResponse,
  MilestoneJournalEntry,
} from '../types/baby';
import type {
  BabyVoiceHistoryItem,
  BabyVoiceMessage,
  BabyVoiceOverview,
  ReminderSchedule,
} from '../types/babyVoice';
import type {
  BabyMovementEntry,
  BabyMovementOverview,
  MovementIntensity,
  MovementType,
} from '../types/babyMovement';
import type {
  CareWellnessOverview,
  SymptomLog,
  WellnessCheckin,
  WhatShouldIDoOverview,
} from '../types/wellness';
import type { ExtractedMetricItem, MedicalReport } from '../types/report';
import type {
  AppointmentsOverview,
  FamilyJourneyOverview,
  FamilyShareMember,
  FamilySupportNote,
  PrenatalAppointment,
  SharedFamilyView,
} from '../types/familyAppointments';
import type { LearningCentreOverview } from '../types/learning';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'mombae_access_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    const isNetworkError =
      err instanceof TypeError ||
      (err instanceof Error && /failed to fetch|networkerror|load failed/i.test(err.message));
    if (isNetworkError) {
      throw new Error(
        'Unable to reach the MomBae server. Please make sure the backend API is running and try again.'
      );
    }
    throw err instanceof Error ? err : new Error('Network request failed.');
  }

  if (!response.ok) {
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new Error(
        `MomBae backend server is unavailable (${response.status}). Please make sure the API server is running.`
      );
    }

    let message = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      if (typeof errData.detail === 'string') {
        message = errData.detail;
      } else if (Array.isArray(errData.detail) && errData.detail[0]?.msg) {
        message = errData.detail[0].msg;
      }
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const authApi = {
  register: (payload: { email: string; full_name: string; password: string; phone?: string }) =>
    request<AuthTokenResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthTokenResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ message: string }>('/auth/logout', {
      method: 'POST',
    }),

  forgotPassword: (email: string) =>
    request<{ message: string; reset_token?: string | null }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  resetPassword: (payload: { token: string; new_password: string }) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: { current_password: string; new_password: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const profileApi = {
  getFullProfile: () => request<FullProfile>('/profile'),

  updateUserProfile: (payload: { full_name?: string; phone?: string }) =>
    request<FullProfile>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  upsertPregnancy: (payload: {
    last_menstrual_period?: string | null;
    pregnancy_start_date?: string | null;
    estimated_due_date?: string | null;
    baby_nickname?: string | null;
    first_pregnancy?: 'yes' | 'no' | 'prefer_not_to_say' | null;
    healthcare_provider?: string | null;
    notes?: string | null;
  }) =>
    request<PregnancyProfile>('/profile/pregnancy', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updatePreferences: (payload: Partial<UserPreferences>) =>
    request<UserPreferences>('/profile/preferences', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteAccount: () =>
    request<{ message: string }>('/profile', {
      method: 'DELETE',
    }),
};

export const dashboardApi = {
  getDashboard: () => request<DashboardResponse>('/dashboard'),
};

export const babyApi = {
  listWeeks: () => request<BabyWeekSummary[]>('/baby/weeks'),

  getWeekDetail: (week: number) => request<BabyWeekDetail>(`/baby/weeks/${week}`),

  addFavorite: (week: number) =>
    request<{ week: number; is_favorite: boolean }>(`/baby/favorites/${week}`, {
      method: 'POST',
    }),

  removeFavorite: (week: number) =>
    request<{ week: number; is_favorite: boolean }>(`/baby/favorites/${week}`, {
      method: 'DELETE',
    }),

  listJournal: (week?: number) =>
    request<MilestoneJournalEntry[]>(
      week !== undefined ? `/baby/journal?week=${week}` : '/baby/journal'
    ),

  createJournal: (payload: { week: number; title: string; note: string }) =>
    request<MilestoneJournalEntry>('/baby/journal', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteJournal: (entryId: number) =>
    request<{ message: string }>(`/baby/journal/${entryId}`, {
      method: 'DELETE',
    }),
};

export const babyVoiceApi = {
  getOverview: (category?: string) =>
    request<BabyVoiceOverview>(
      category ? `/baby-voice?category=${encodeURIComponent(category)}` : '/baby-voice'
    ),

  listMessages: (category?: string) =>
    request<BabyVoiceMessage[]>(
      category ? `/baby-voice/messages?category=${encodeURIComponent(category)}` : '/baby-voice/messages'
    ),

  logPlay: (payload: {
    message_id?: number;
    category?: string;
    custom_text?: string;
    status?: 'played' | 'completed' | 'snoozed';
  }) =>
    request<BabyVoiceHistoryItem>('/baby-voice/play', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createReminder: (payload: {
    category: string;
    label: string;
    scheduled_time: string;
    frequency: string;
    is_enabled?: boolean;
  }) =>
    request<ReminderSchedule>('/baby-voice/reminders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateReminder: (
    reminderId: number,
    payload: {
      label?: string;
      scheduled_time?: string;
      frequency?: string;
      is_enabled?: boolean;
    }
  ) =>
    request<ReminderSchedule>(`/baby-voice/reminders/${reminderId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  actOnReminder: (
    reminderId: number,
    payload: { action: 'complete' | 'snooze'; snooze_minutes?: number }
  ) =>
    request<ReminderSchedule>(`/baby-voice/reminders/${reminderId}/action`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteReminder: (reminderId: number) =>
    request<{ message: string }>(`/baby-voice/reminders/${reminderId}`, {
      method: 'DELETE',
    }),
};

export const babyMovementsApi = {
  getOverview: (params?: {
    date?: string;
    month?: string;
    movement_type?: string;
    days?: number;
  }) => {
    const search = new URLSearchParams();
    if (params?.date) search.set('date', params.date);
    if (params?.month) search.set('month', params.month);
    if (params?.movement_type) search.set('movement_type', params.movement_type);
    if (params?.days) search.set('days', String(params.days));
    const qs = search.toString();
    return request<BabyMovementOverview>(qs ? `/baby-movements?${qs}` : '/baby-movements');
  },

  createEntry: (payload: {
    movement_date?: string;
    movement_time?: string;
    movement_type: MovementType;
    intensity: MovementIntensity;
    kick_count: number;
    duration_minutes?: number | null;
    notes?: string | null;
  }) =>
    request<BabyMovementEntry>('/baby-movements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteEntry: (entryId: number) =>
    request<{ message: string }>(`/baby-movements/${entryId}`, {
      method: 'DELETE',
    }),
};

export const careWellnessApi = {
  getOverview: () => request<CareWellnessOverview>('/care-wellness'),

  upsertCheckin: (payload: {
    mood: string;
    energy_level: number;
    water_glasses: number;
    yoga_completed: boolean;
    breathing_completed: boolean;
    reflection_note?: string | null;
  }) =>
    request<WellnessCheckin>('/care-wellness/checkin', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const whatShouldIDoApi = {
  getOverview: (params?: { urgency?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.urgency) search.set('urgency', params.urgency);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return request<WhatShouldIDoOverview>(qs ? `/what-should-i-do?${qs}` : '/what-should-i-do');
  },

  createLog: (payload: {
    symptom_key: string;
    symptom_title: string;
    severity: string;
    notes?: string | null;
  }) =>
    request<SymptomLog>('/what-should-i-do/logs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteLog: (logId: number) =>
    request<{ message: string }>(`/what-should-i-do/logs/${logId}`, {
      method: 'DELETE',
    }),
};

export const reportsApi = {
  list: () => request<MedicalReport[]>('/reports'),

  upload: (formData: FormData): Promise<MedicalReport> =>
    request<MedicalReport>('/reports/upload', {
      method: 'POST',
      body: formData,
    }),

  verify: (
    reportId: number,
    payload: { is_verified: boolean; extracted_metrics: ExtractedMetricItem[] }
  ) =>
    request<MedicalReport>(`/reports/${reportId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  delete: (reportId: number) =>
    request<{ message: string }>(`/reports/${reportId}`, {
      method: 'DELETE',
    }),
};

export const familyApi = {
  getOverview: () => request<FamilyJourneyOverview>('/family'),

  addMember: (payload: {
    member_name: string;
    relationship: string;
    email?: string | null;
    can_view_week_progress: boolean;
    can_view_milestones: boolean;
    can_view_movement_summary: boolean;
  }) =>
    request<FamilyShareMember>('/family/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMember: (
    memberId: number,
    payload: {
      can_view_week_progress?: boolean;
      can_view_milestones?: boolean;
      can_view_movement_summary?: boolean;
      is_active?: boolean;
    }
  ) =>
    request<FamilyShareMember>(`/family/members/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  removeMember: (memberId: number) =>
    request<{ message: string }>(`/family/members/${memberId}`, {
      method: 'DELETE',
    }),

  addNote: (payload: { author_name: string; relationship: string; message: string }) =>
    request<FamilySupportNote>('/family/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteNote: (noteId: number) =>
    request<{ message: string }>(`/family/notes/${noteId}`, {
      method: 'DELETE',
    }),

  previewShared: (shareToken: string) =>
    request<SharedFamilyView>(`/family/shared/${encodeURIComponent(shareToken)}`),
};

export const appointmentsApi = {
  getOverview: () => request<AppointmentsOverview>('/appointments'),

  create: (payload: {
    title: string;
    doctor_name?: string | null;
    clinic_location?: string | null;
    appointment_date: string;
    appointment_time: string;
    appointment_type: string;
    questions_to_ask?: string | null;
  }) =>
    request<PrenatalAppointment>('/appointments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (
    appointmentId: number,
    payload: {
      status?: string;
      visit_summary?: string | null;
      questions_to_ask?: string | null;
    }
  ) =>
    request<PrenatalAppointment>(`/appointments/${appointmentId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  delete: (appointmentId: number) =>
    request<{ message: string }>(`/appointments/${appointmentId}`, {
      method: 'DELETE',
    }),
};

export const learningApi = {
  getOverview: (params?: { category?: string; q?: string }) => {
    const search = new URLSearchParams();
    if (params?.category) search.set('category', params.category);
    if (params?.q) search.set('q', params.q);
    const qs = search.toString();
    return request<LearningCentreOverview>(qs ? `/learning-centre?${qs}` : '/learning-centre');
  },
};
