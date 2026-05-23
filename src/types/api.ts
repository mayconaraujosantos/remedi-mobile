// ─── Auth ────────────────────────────────────────────────────────────────────

export interface RegisterPayload {
  fullName: string
  email: string
  password: string
  phone?: string
  timezone?: string
  locale?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
  expiresIn: number // seconds
}

// ─── User ────────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string
  fullName: string
  email: string
  phone?: string
  timezone: string
  locale: string
  createdAt: string
  updatedAt: string
}

// ─── Devices ─────────────────────────────────────────────────────────────────

export interface RegisterDevicePayload {
  platform: 'ios' | 'android'
  pushToken: string
}

export interface UserDevice {
  id: string
  userId: string
  platform: 'ios' | 'android'
  pushToken: string
  isActive: boolean
  createdAt: string
}

// ─── Medications ─────────────────────────────────────────────────────────────

export type DosageForm = 'tablet' | 'capsule' | 'liquid' | 'injection' | 'cream' | 'drops' | 'inhaler' | 'patch'

export interface PresignedUrlResponse {
  url: string
  objectKey: string
  expiresIn: number // seconds
}

export interface Schedule {
  type: 'ONCE' | 'DAILY' | 'WEEKLY' | 'INTERVAL'
  times: string[]       // HH:MM format, e.g. "08:00"
  intervalHours?: number
  daysOfWeek?: number[] // 0=Sun … 6=Sat
  startDate: string     // ISO date-time (backend requires date-time, not just date)
  endDate?: string      // ISO date-time
}

export interface Medication {
  id: string
  name: string
  description?: string
  doseAmount: number | null
  doseUnit: string | null
  dosageForm: DosageForm | null
  imageUrl: string | null
  color: string | null
  instructions: string | null
  categoryId?: string
  schedule: Schedule
  active: boolean
  // Legacy field — may still arrive from older API responses
  dosage?: string
}

// ─── Categories ──────────────────────────────────────────────────────────────

export interface Category {
  id: string
  name: string
  color?: string
}

// ─── Dose Events ─────────────────────────────────────────────────────────────

export type DoseStatus =
  | 'PENDING'
  | 'NOTIFIED'
  | 'TAKEN'
  | 'SKIPPED'
  | 'MISSED'
  | 'SNOOZED'

export interface DoseEvent {
  id: string
  userId: string
  prescriptionId: string  // required per backend.yml (not optional)
  scheduledAt: string
  status: DoseStatus
  takenAt: string | null
  skippedAt: string | null
  notifiedAt: string | null
  snoozedTo: string | null
  createdAt: string
  updatedAt: string
}

export interface PaginatedResponse<T> {
  items: T[]
  pagination: {
    page: number
    per_page: number
    total: number
    total_pages: number
    has_next: boolean
    has_prev: boolean
  }
}

// ─── Adherence ───────────────────────────────────────────────────────────────

export interface AdherenceSummary {
  from: string
  to: string
  prescriptionId?: string
  total: number
  took: number
  skipped: number
  missed: number
  adherenceRate: number // 0–1, e.g. 0.8750
}

// backend.yml: AdherenceLog (used in GET /adherence/history)
export interface AdherenceLog {
  id: string
  prescriptionId: string
  prescriptionName?: string
  scheduledAt: string
  status: DoseStatus
  takenAt: string | null
  skippedAt: string | null
  createdAt: string
}

// ─── Batch ───────────────────────────────────────────────────────────────────

export interface BatchResponse {
  processed: number
  succeeded: number
  failed: number
  results: Array<{
    id: string
    status: 'success' | 'not_found' | 'conflict'
    error?: string
  }>
}
