import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { DailyCheckInView } from './components/DailyCheckInView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ManagerAdminView } from './components/ManagerAdminView';
import {
  INITIAL_EMPLOYEES,
  INITIAL_LOGS,
  INITIAL_SHIFTS,
  INITIAL_ZONES,
} from './data/seedData';
import {
  auth,
  createAttendanceLogInFirestore,
  createEmployeeInFirestore,
  createZoneInFirestore,
  deleteEmployeeFromFirestore,
  ensureUserProfile,
  fetchWorkspaceData,
  sanitizeEmpCode,
  seedSampleWorkforceToFirestore,
  signInWithGooglePopup,
  signOutFirebase,
  updateEmployeeLockInFirestore,
  updateEmployeePunchInFirestore,
  updateZoneInFirestore,
} from './lib/firebase';
import type {
  AppMode,
  AttendanceLogEntry,
  Employee,
  LocationZone,
  ShiftSchedule,
} from './types';

function currentTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function GeoShiftApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [mode, setMode] = useState<AppMode>('checkin');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [activeEmployeeId, setActiveEmployeeId] = useState<string>('EMP-1042');

  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [zones, setZones] = useState<LocationZone[]>(INITIAL_ZONES);
  const [shifts, setShifts] = useState<ShiftSchedule[]>(INITIAL_SHIFTS);
  const [logs, setLogs] = useState<AttendanceLogEntry[]>(INITIAL_LOGS);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setSyncing(true);
        try {
          await ensureUserProfile(firebaseUser);
          const data = await fetchWorkspaceData(firebaseUser.uid);
          if (data.employees.length > 0) {
            setEmployees(data.employees);
          }
          if (data.zones.length > 0) {
            setZones(data.zones);
          }
          if (data.shifts.length > 0) {
            setShifts(data.shifts);
          }
          if (data.logs.length > 0) {
            setLogs(data.logs);
          }
        } catch (err) {
          console.error(err);
        } finally {
          setSyncing(false);
        }
      }
    });
    return unsubscribe;
  }, []);

  const activeEmployee = useMemo(
    () =>
      employees.find((e) => e.id === activeEmployeeId) ||
      employees[0] ||
      INITIAL_EMPLOYEES[0],
    [employees, activeEmployeeId]
  );

  const handleSignIn = async () => {
    setAuthError(null);
    setSyncing(true);
    try {
      const signedInUser = await signInWithGooglePopup();
      await ensureUserProfile(signedInUser);
      const existing = await fetchWorkspaceData(signedInUser.uid);
      if (
        existing.employees.length === 0 &&
        !localStorage.getItem(`geoshift_seeded_${signedInUser.uid}`)
      ) {
        await seedSampleWorkforceToFirestore(signedInUser.uid);
        localStorage.setItem(`geoshift_seeded_${signedInUser.uid}`, '1');
        const seeded = await fetchWorkspaceData(signedInUser.uid);
        if (seeded.employees.length > 0) setEmployees(seeded.employees);
        if (seeded.zones.length > 0) setZones(seeded.zones);
        if (seeded.shifts.length > 0) setShifts(seeded.shifts);
        if (seeded.logs.length > 0) setLogs(seeded.logs);
      } else {
        if (existing.employees.length > 0) setEmployees(existing.employees);
        if (existing.zones.length > 0) setZones(existing.zones);
        if (existing.shifts.length > 0) setShifts(existing.shifts);
        if (existing.logs.length > 0) setLogs(existing.logs);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in.'
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    await signOutFirebase();
    setEmployees(INITIAL_EMPLOYEES);
    setZones(INITIAL_ZONES);
    setShifts(INITIAL_SHIFTS);
    setLogs(INITIAL_LOGS);
  };

  const handleClockIn = async (emp: Employee, accuracy: string) => {
    const t = currentTimeStr();
    const updatedEmp: Employee = {
      ...emp,
      status: 'in',
      clockIn: t,
      hours: '0h 00m',
      accuracy,
    };
    const newLog: AttendanceLogEntry = {
      id: `log-${Date.now()}`,
      employeeId: emp.id,
      title: 'Clocked In',
      detail: `${emp.zone} • ${accuracy}`,
      icon: 'login',
      timeStr: t,
      dateStr: 'Dec 13',
      zone: emp.zone,
    };

    setEmployees((prev) =>
      prev.map((item) => (item.id === emp.id ? updatedEmp : item))
    );
    setLogs((prev) => [newLog, ...prev]);

    if (user && emp.docId) {
      await updateEmployeePunchInFirestore(emp.docId, {
        status: 'in',
        clockIn: t,
        hours: '0h 00m',
        accuracy,
      });
      await createAttendanceLogInFirestore(user.uid, newLog);
    }
  };

  const handleClockOut = async (emp: Employee, elapsedFormatted: string) => {
    const t = currentTimeStr();
    const updatedEmp: Employee = {
      ...emp,
      status: 'out',
      hours: elapsedFormatted,
      accuracy: '--',
    };
    const newLog: AttendanceLogEntry = {
      id: `log-${Date.now()}`,
      employeeId: emp.id,
      title: 'Clocked Out',
      detail: `${emp.zone} • Shift ended`,
      icon: 'logout',
      timeStr: t,
      dateStr: 'Dec 13',
      zone: emp.zone,
    };

    setEmployees((prev) =>
      prev.map((item) => (item.id === emp.id ? updatedEmp : item))
    );
    setLogs((prev) => [newLog, ...prev]);

    if (user && emp.docId) {
      await updateEmployeePunchInFirestore(emp.docId, {
        status: 'out',
        clockIn: emp.clockIn,
        hours: elapsedFormatted,
        accuracy: '--',
      });
      await createAttendanceLogInFirestore(user.uid, newLog);
    }
  };

  const handleToggleBreak = async (emp: Employee) => {
    const t = currentTimeStr();
    const nextStatus = emp.status === 'break' ? 'in' : 'break';
    const newLog: AttendanceLogEntry =
      nextStatus === 'break'
        ? {
            id: `log-${Date.now()}`,
            employeeId: emp.id,
            title: 'Break Started',
            detail: 'Timer paused',
            icon: 'coffee',
            timeStr: t,
            dateStr: 'Dec 13',
            zone: emp.zone,
          }
        : {
            id: `log-${Date.now()}`,
            employeeId: emp.id,
            title: 'Shift Resumed',
            detail: `${emp.zone} • Timer active`,
            icon: 'play_arrow',
            timeStr: t,
            dateStr: 'Dec 13',
            zone: emp.zone,
          };

    setEmployees((prev) =>
      prev.map((item) =>
        item.id === emp.id ? { ...item, status: nextStatus } : item
      )
    );
    setLogs((prev) => [newLog, ...prev]);

    if (user && emp.docId) {
      await updateEmployeePunchInFirestore(emp.docId, {
        status: nextStatus,
        clockIn: emp.clockIn,
        hours: emp.hours,
        accuracy: emp.accuracy,
      });
      await createAttendanceLogInFirestore(user.uid, newLog);
    }
  };

  const handleAddEmployee = async (payload: {
    name: string;
    id: string;
    role: string;
    zone: string;
  }) => {
    const parts = payload.name.split(/\s+/);
    const initials = (
      (parts[0]?.[0] || 'G') + (parts[1]?.[0] || '')
    ).toUpperCase();
    const matchedZone = zones.find((z) => z.name === payload.zone);
    const branch = matchedZone?.branch || 'Branch #04';
    const cleanId = sanitizeEmpCode(payload.id);

    const newEmployee: Employee = {
      id: cleanId,
      name: payload.name,
      initials,
      role: payload.role.includes('•') ? payload.role : `${payload.role} • ${branch}`,
      branch,
      email: `${payload.name.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@geoshift.io`,
      phone: '+1 (415) 555-0190',
      zone: payload.zone,
      accuracy: '--',
      clockIn: '--:--',
      hours: '0h 00m',
      status: 'out',
      locked: false,
      device: 'GeoShift Mobile App v2.4',
      schedule: 'Morning Shift • 08:30 – 17:00',
    };

    setEmployees((prev) => [newEmployee, ...prev]);

    if (user) {
      const docId = await createEmployeeInFirestore(user.uid, newEmployee);
      setEmployees((prev) =>
        prev.map((e) => (e.id === cleanId ? { ...e, docId } : e))
      );
    }
  };

  const handleToggleLock = async (emp: Employee) => {
    const nextLocked = !emp.locked;
    const nextAccuracy = nextLocked
      ? 'Locked'
      : emp.status === 'out'
      ? '--'
      : '12m GPS';

    setEmployees((prev) =>
      prev.map((item) =>
        item.id === emp.id
          ? { ...item, locked: nextLocked, accuracy: nextAccuracy }
          : item
      )
    );

    if (user && emp.docId) {
      await updateEmployeeLockInFirestore(emp.docId, nextLocked, nextAccuracy);
    }
  };

  const handleRemoveEmployee = async (emp: Employee) => {
    setEmployees((prev) => prev.filter((item) => item.id !== emp.id));
    if (user && emp.docId) {
      await deleteEmployeeFromFirestore(emp.docId);
    }
  };

  const handleAddZone = async (zoneData: Omit<LocationZone, 'id' | 'docId'>) => {
    const tempId = `zone-${Date.now()}`;
    const newZone: LocationZone = { id: tempId, ...zoneData };
    setZones((prev) => [...prev, newZone]);
    if (user) {
      const docId = await createZoneInFirestore(user.uid, zoneData);
      setZones((prev) =>
        prev.map((z) => (z.id === tempId ? { ...z, id: docId, docId } : z))
      );
    }
  };

  const handleToggleZoneActive = async (zone: LocationZone) => {
    const updated = { ...zone, active: !zone.active };
    setZones((prev) => prev.map((z) => (z.id === zone.id ? updated : z)));
    if (user && zone.docId) {
      await updateZoneInFirestore(zone.docId, {
        name: updated.name,
        branch: updated.branch,
        radiusMeters: updated.radiusMeters,
        lat: updated.lat,
        lng: updated.lng,
        active: updated.active,
      });
    }
  };

  const handleUpdateZoneRadius = async (
    zone: LocationZone,
    radiusMeters: number
  ) => {
    const updated = { ...zone, radiusMeters };
    setZones((prev) => prev.map((z) => (z.id === zone.id ? updated : z)));
    if (user && zone.docId) {
      await updateZoneInFirestore(zone.docId, {
        name: updated.name,
        branch: updated.branch,
        radiusMeters: updated.radiusMeters,
        lat: updated.lat,
        lng: updated.lng,
        active: updated.active,
      });
    }
  };

  const isProfileView = mode === 'admin' && selectedEmployeeId !== null;
  const isAdminListView = mode === 'admin' && selectedEmployeeId === null;

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col">
      {/* Slim Top Workspace Switcher & Cloud Sync Bar */}
      <header className="sticky top-0 z-40 h-11 bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md flex items-center justify-between gap-gutter-lg">
        <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap shrink-0">
          GeoShift
        </span>

        <nav aria-label="Workspace views" className="flex items-center gap-gutter-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              setMode('checkin');
              setSelectedEmployeeId(null);
            }}
            className={`font-label text-label-md py-gutter-xs border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 ${
              mode === 'checkin'
                ? 'border-light-primary text-light-primary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Daily Check-In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setSelectedEmployeeId(null);
            }}
            className={`font-label text-label-md py-gutter-xs border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 ${
              isAdminListView
                ? 'border-light-primary text-light-primary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Manager Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setSelectedEmployeeId(activeEmployee.id);
            }}
            className={`font-label text-label-md py-gutter-xs border-b-2 transition-colors duration-state-change whitespace-nowrap shrink-0 ${
              isProfileView
                ? 'border-light-primary text-light-primary'
                : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Employee Profile
          </button>
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          {!authReady ? null : user ? (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={syncing}
              className="px-gutter-sm py-gutter-xs rounded-sm border border-light-outline-variant bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-state-change"
            >
              {syncing ? 'Syncing…' : 'Sign Out'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              disabled={syncing}
              className="px-gutter-sm py-gutter-xs rounded-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-state-change"
            >
              {syncing ? 'Connecting…' : 'Sign In with Google'}
            </button>
          )}
        </div>
      </header>

      {authError && (
        <div
          role="alert"
          className="bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-xs font-body text-body-md flex items-center justify-between gap-gutter-sm"
        >
          <span>{authError}</span>
          <button
            type="button"
            onClick={() => setAuthError(null)}
            className="font-label text-label-md underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {mode === 'checkin' ? (
        <DailyCheckInView
          employee={activeEmployee}
          employees={employees}
          zones={zones}
          shifts={shifts}
          logs={logs}
          onSelectEmployeeId={setActiveEmployeeId}
          onClockIn={handleClockIn}
          onClockOut={handleClockOut}
          onToggleBreak={handleToggleBreak}
          onSwitchToAdmin={() => {
            setMode('admin');
            setSelectedEmployeeId(null);
          }}
        />
      ) : (
        <ManagerAdminView
          employees={employees}
          zones={zones}
          shifts={shifts}
          selectedEmployeeId={selectedEmployeeId}
          onSelectEmployee={setSelectedEmployeeId}
          onAddEmployee={handleAddEmployee}
          onToggleLock={handleToggleLock}
          onRemoveEmployee={handleRemoveEmployee}
          onAddZone={handleAddZone}
          onToggleZoneActive={handleToggleZoneActive}
          onUpdateZoneRadius={handleUpdateZoneRadius}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GeoShiftApp />
    </ErrorBoundary>
  );
}
