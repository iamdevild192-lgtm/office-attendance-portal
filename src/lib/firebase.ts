import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  INITIAL_EMPLOYEES,
  INITIAL_LOGS,
  INITIAL_SHIFTS,
  INITIAL_ZONES,
} from '../data/seedData';
import {
  FIELD_LIMITS,
  type AttendanceLogEntry,
  type Employee,
  type LocationZone,
  type ShiftSchedule,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGooglePopup(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function clampStr(val: string, max: number, fallback = '-'): string {
  const trimmed = val.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, max);
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 128) || 'doc_item';
}

export function sanitizeEmpCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '-');
  if (cleaned.length < 2) return 'EMP-0001';
  return cleaned.slice(0, FIELD_LIMITS.idMax);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDocs(
      query(collection(db, 'users'), where('uid', '==', user.uid), limit(1))
    );
    if (snap.empty) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: clampStr(user.displayName || user.email || 'GeoShift User', FIELD_LIMITS.nameMax, 'GeoShift User'),
        role: 'employee',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Non-fatal if user doc already exists or permission check differs
    console.warn('User profile sync skipped:', path, error);
  }
}

export async function fetchWorkspaceData(uid: string): Promise<{
  employees: Employee[];
  zones: LocationZone[];
  shifts: ShiftSchedule[];
  logs: AttendanceLogEntry[];
}> {
  try {
    const [empSnap, zoneSnap, shiftSnap, logSnap] = await Promise.all([
      getDocs(query(collection(db, 'employees'), where('ownerUid', '==', uid), limit(50))),
      getDocs(query(collection(db, 'zones'), where('ownerUid', '==', uid), limit(25))),
      getDocs(query(collection(db, 'shifts'), where('ownerUid', '==', uid), limit(25))),
      getDocs(query(collection(db, 'attendanceLogs'), where('ownerUid', '==', uid), limit(50))),
    ]);

    const employees: Employee[] = empSnap.docs.map((d) => {
      const data = d.data();
      return {
        docId: d.id,
        id: String(data.id),
        ownerUid: String(data.ownerUid),
        name: String(data.name),
        initials: String(data.initials),
        role: String(data.role),
        branch: String(data.branch),
        email: String(data.email),
        phone: String(data.phone),
        zone: String(data.zone),
        accuracy: String(data.accuracy),
        clockIn: String(data.clockIn),
        hours: String(data.hours),
        status: (data.status as Employee['status']) || 'out',
        locked: Boolean(data.locked),
        device: String(data.device),
        schedule: String(data.schedule),
      };
    });

    const zones: LocationZone[] = zoneSnap.docs.map((d) => {
      const data = d.data();
      return {
        docId: d.id,
        id: d.id,
        name: String(data.name),
        branch: String(data.branch),
        radiusMeters: Number(data.radiusMeters),
        lat: String(data.lat),
        lng: String(data.lng),
        active: Boolean(data.active),
      };
    });

    const shifts: ShiftSchedule[] = shiftSnap.docs.map((d) => {
      const data = d.data();
      return {
        docId: d.id,
        id: d.id,
        name: String(data.name),
        branch: String(data.branch),
        zone: String(data.zone),
        startTime: String(data.startTime),
        endTime: String(data.endTime),
        durationLabel: String(data.durationLabel),
        assignedCount: Number(data.assignedCount),
      };
    });

    const logs: AttendanceLogEntry[] = logSnap.docs.map((d) => {
      const data = d.data();
      return {
        docId: d.id,
        id: d.id,
        employeeId: String(data.employeeId),
        title: String(data.title),
        detail: String(data.detail),
        icon: String(data.icon),
        timeStr: String(data.timeStr),
        dateStr: String(data.dateStr),
        zone: String(data.zone),
      };
    });

    return { employees, zones, shifts, logs };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'employees');
  }
}

export async function seedSampleWorkforceToFirestore(uid: string): Promise<void> {
  const batch = writeBatch(db);
  try {
    for (const emp of INITIAL_EMPLOYEES) {
      const docId = sanitizeDocId(`${uid}_${emp.id}`);
      batch.set(doc(db, 'employees', docId), {
        id: sanitizeEmpCode(emp.id),
        ownerUid: uid,
        name: clampStr(emp.name, FIELD_LIMITS.nameMax),
        initials: clampStr(emp.initials, FIELD_LIMITS.initialsMax, 'GS'),
        role: clampStr(emp.role, FIELD_LIMITS.roleMax),
        branch: clampStr(emp.branch, FIELD_LIMITS.branchMax),
        email: clampStr(emp.email, FIELD_LIMITS.emailMax),
        phone: clampStr(emp.phone, FIELD_LIMITS.phoneMax),
        zone: clampStr(emp.zone, FIELD_LIMITS.zoneMax),
        accuracy: clampStr(emp.accuracy, FIELD_LIMITS.accuracyMax, '--'),
        clockIn: clampStr(emp.clockIn, FIELD_LIMITS.clockInMax, '--:--'),
        hours: clampStr(emp.hours, FIELD_LIMITS.hoursMax, '0h 00m'),
        status: emp.status,
        locked: emp.locked,
        device: clampStr(emp.device, FIELD_LIMITS.deviceMax),
        schedule: clampStr(emp.schedule, FIELD_LIMITS.scheduleMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const z of INITIAL_ZONES) {
      const docId = sanitizeDocId(`${uid}_${z.id}`);
      batch.set(doc(db, 'zones', docId), {
        ownerUid: uid,
        name: clampStr(z.name, FIELD_LIMITS.zoneMax),
        branch: clampStr(z.branch, FIELD_LIMITS.branchMax),
        radiusMeters: z.radiusMeters,
        lat: clampStr(z.lat, 32),
        lng: clampStr(z.lng, 32),
        active: z.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const s of INITIAL_SHIFTS) {
      const docId = sanitizeDocId(`${uid}_${s.id}`);
      batch.set(doc(db, 'shifts', docId), {
        ownerUid: uid,
        name: clampStr(s.name, 80),
        branch: clampStr(s.branch, FIELD_LIMITS.branchMax),
        zone: clampStr(s.zone, FIELD_LIMITS.zoneMax),
        startTime: clampStr(s.startTime, 16),
        endTime: clampStr(s.endTime, 16),
        durationLabel: clampStr(s.durationLabel, 32),
        assignedCount: s.assignedCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const l of INITIAL_LOGS) {
      const docId = sanitizeDocId(`${uid}_${l.id}`);
      batch.set(doc(db, 'attendanceLogs', docId), {
        ownerUid: uid,
        employeeId: sanitizeEmpCode(l.employeeId),
        title: clampStr(l.title, FIELD_LIMITS.logTitleMax),
        detail: clampStr(l.detail, FIELD_LIMITS.logDetailMax),
        icon: clampStr(l.icon, 32),
        timeStr: clampStr(l.timeStr, 16),
        dateStr: clampStr(l.dateStr, 32),
        zone: clampStr(l.zone, FIELD_LIMITS.zoneMax),
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'employees');
  }
}

export async function createEmployeeInFirestore(
  uid: string,
  emp: Employee
): Promise<string> {
  const docId = sanitizeDocId(`${uid}_${emp.id}_${Date.now()}`);
  const path = `employees/${docId}`;
  try {
    await setDoc(doc(db, 'employees', docId), {
      id: sanitizeEmpCode(emp.id),
      ownerUid: uid,
      name: clampStr(emp.name, FIELD_LIMITS.nameMax),
      initials: clampStr(emp.initials, FIELD_LIMITS.initialsMax, 'GS'),
      role: clampStr(emp.role, FIELD_LIMITS.roleMax),
      branch: clampStr(emp.branch, FIELD_LIMITS.branchMax),
      email: clampStr(emp.email, FIELD_LIMITS.emailMax),
      phone: clampStr(emp.phone, FIELD_LIMITS.phoneMax),
      zone: clampStr(emp.zone, FIELD_LIMITS.zoneMax),
      accuracy: clampStr(emp.accuracy, FIELD_LIMITS.accuracyMax, '--'),
      clockIn: clampStr(emp.clockIn, FIELD_LIMITS.clockInMax, '--:--'),
      hours: clampStr(emp.hours, FIELD_LIMITS.hoursMax, '0h 00m'),
      status: emp.status,
      locked: emp.locked,
      device: clampStr(emp.device, FIELD_LIMITS.deviceMax),
      schedule: clampStr(emp.schedule, FIELD_LIMITS.scheduleMax),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEmployeePunchInFirestore(
  docId: string,
  updates: Pick<Employee, 'status' | 'clockIn' | 'hours' | 'accuracy'>
): Promise<void> {
  const path = `employees/${docId}`;
  try {
    await updateDoc(doc(db, 'employees', docId), {
      status: updates.status,
      clockIn: clampStr(updates.clockIn, FIELD_LIMITS.clockInMax, '--:--'),
      hours: clampStr(updates.hours, FIELD_LIMITS.hoursMax, '0h 00m'),
      accuracy: clampStr(updates.accuracy, FIELD_LIMITS.accuracyMax, '--'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEmployeeLockInFirestore(
  docId: string,
  locked: boolean,
  accuracy: string
): Promise<void> {
  const path = `employees/${docId}`;
  try {
    await updateDoc(doc(db, 'employees', docId), {
      locked,
      accuracy: clampStr(accuracy, FIELD_LIMITS.accuracyMax, '--'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEmployeeFromFirestore(docId: string): Promise<void> {
  const path = `employees/${docId}`;
  try {
    await deleteDoc(doc(db, 'employees', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createAttendanceLogInFirestore(
  uid: string,
  entry: Omit<AttendanceLogEntry, 'id' | 'docId'>
): Promise<string> {
  const docId = sanitizeDocId(`${uid}_log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `attendanceLogs/${docId}`;
  try {
    await setDoc(doc(db, 'attendanceLogs', docId), {
      ownerUid: uid,
      employeeId: sanitizeEmpCode(entry.employeeId),
      title: clampStr(entry.title, FIELD_LIMITS.logTitleMax),
      detail: clampStr(entry.detail, FIELD_LIMITS.logDetailMax),
      icon: clampStr(entry.icon, 32, 'schedule'),
      timeStr: clampStr(entry.timeStr, 16, '00:00'),
      dateStr: clampStr(entry.dateStr, 32, 'Dec 13'),
      zone: clampStr(entry.zone, FIELD_LIMITS.zoneMax),
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createZoneInFirestore(
  uid: string,
  zone: Omit<LocationZone, 'id' | 'docId'>
): Promise<string> {
  const docId = sanitizeDocId(`${uid}_zone_${Date.now()}`);
  const path = `zones/${docId}`;
  try {
    await setDoc(doc(db, 'zones', docId), {
      ownerUid: uid,
      name: clampStr(zone.name, FIELD_LIMITS.zoneMax),
      branch: clampStr(zone.branch, FIELD_LIMITS.branchMax),
      radiusMeters: Math.min(5000, Math.max(25, Number(zone.radiusMeters) || 150)),
      lat: clampStr(zone.lat, 32),
      lng: clampStr(zone.lng, 32),
      active: zone.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateZoneInFirestore(
  docId: string,
  zone: Omit<LocationZone, 'id' | 'docId'>
): Promise<void> {
  const path = `zones/${docId}`;
  try {
    await updateDoc(doc(db, 'zones', docId), {
      name: clampStr(zone.name, FIELD_LIMITS.zoneMax),
      branch: clampStr(zone.branch, FIELD_LIMITS.branchMax),
      radiusMeters: Math.min(5000, Math.max(25, Number(zone.radiusMeters) || 150)),
      lat: clampStr(zone.lat, 32),
      lng: clampStr(zone.lng, 32),
      active: zone.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
