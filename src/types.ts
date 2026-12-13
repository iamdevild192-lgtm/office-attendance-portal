export type AttendanceStatus = 'in' | 'break' | 'out';

export type AppMode = 'checkin' | 'admin';

export type EmployeeTab = 'checkin' | 'history' | 'schedule' | 'profile';

export type AdminSection = 'attendance' | 'zones' | 'schedules' | 'reports';

export interface ShiftHistoryEntry {
  date: string;
  zone: string;
  clockIn: string;
  clockOut: string;
  totalHours: string;
  status: 'Active' | 'On Time' | 'On Break';
}

export interface Employee {
  docId?: string;
  id: string;
  ownerUid?: string;
  name: string;
  initials: string;
  role: string;
  branch: string;
  email: string;
  phone: string;
  zone: string;
  accuracy: string;
  clockIn: string;
  hours: string;
  status: AttendanceStatus;
  locked: boolean;
  device: string;
  schedule: string;
  weeklyHours?: string;
  onTimeRatio?: string;
  missedShifts?: number;
  history?: ShiftHistoryEntry[];
}

export interface AttendanceLogEntry {
  docId?: string;
  id: string;
  employeeId: string;
  title: string;
  detail: string;
  icon: string;
  timeStr: string;
  dateStr: string;
  zone: string;
}

export interface LocationZone {
  docId?: string;
  id: string;
  name: string;
  branch: string;
  radiusMeters: number;
  lat: string;
  lng: string;
  active: boolean;
}

export interface ShiftSchedule {
  docId?: string;
  id: string;
  name: string;
  branch: string;
  zone: string;
  startTime: string;
  endTime: string;
  durationLabel: string;
  assignedCount: number;
}

export const FIELD_LIMITS = {
  idMax: 32,
  nameMax: 100,
  initialsMax: 4,
  roleMax: 100,
  branchMax: 64,
  emailMax: 120,
  phoneMax: 40,
  zoneMax: 100,
  accuracyMax: 32,
  clockInMax: 16,
  hoursMax: 24,
  deviceMax: 80,
  scheduleMax: 80,
  logTitleMax: 80,
  logDetailMax: 160,
  idPattern: /^[A-Za-z0-9_-]+$/,
} as const;
