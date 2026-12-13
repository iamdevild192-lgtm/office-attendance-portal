import React, { useEffect, useMemo, useState } from 'react';
import type {
  AttendanceLogEntry,
  Employee,
  EmployeeTab,
  LocationZone,
  ShiftSchedule,
} from '../types';
import { GeofenceRadar } from './GeofenceRadar';
import { EmployeeStatusBadge } from './StatusBadge';

interface DailyCheckInViewProps {
  employee: Employee;
  employees: Employee[];
  zones: LocationZone[];
  shifts: ShiftSchedule[];
  logs: AttendanceLogEntry[];
  onSelectEmployeeId: (id: string) => void;
  onClockIn: (emp: Employee, accuracy: string) => void;
  onClockOut: (emp: Employee, elapsedFormatted: string) => void;
  onToggleBreak: (emp: Employee) => void;
  onSwitchToAdmin: () => void;
}

function formatDuration(sec: number): string {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatShortHours(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

function currentTimeStr(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const DailyCheckInView: React.FC<DailyCheckInViewProps> = ({
  employee,
  employees,
  zones,
  shifts,
  logs,
  onSelectEmployeeId,
  onClockIn,
  onClockOut,
  onToggleBreak,
  onSwitchToAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<EmployeeTab>('checkin');
  const [logExpanded, setLogExpanded] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() =>
    employee.status === 'in' ? 4 * 3600 + 15 * 60 : 0
  );
  const [gpsAccuracy, setGpsAccuracy] = useState('12m');
  const [gpsCoords, setGpsCoords] = useState('37.7897° N, 122.3972° W');
  const [gpsUpdated, setGpsUpdated] = useState('Verified just now');
  const [gpsRefreshing, setGpsRefreshing] = useState(false);
  const [dotCoords, setDotCoords] = useState({ x: 56, y: 42 });

  const matchedZone = useMemo(
    () => zones.find((z) => z.name === employee.zone) || zones[0],
    [zones, employee.zone]
  );

  // Sync timer baseline when switching active employee
  useEffect(() => {
    if (employee.status === 'out') {
      setElapsedSeconds(0);
    } else if (employee.status === 'in' && elapsedSeconds === 0) {
      setElapsedSeconds(0);
    }
    if (matchedZone) {
      setGpsCoords(`${matchedZone.lat}, ${matchedZone.lng}`);
    }
  }, [employee.id, matchedZone]);

  useEffect(() => {
    if (employee.status !== 'in' || employee.locked) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [employee.status, employee.locked]);

  const employeeLogs = useMemo(
    () => logs.filter((l) => l.employeeId === employee.id),
    [logs, employee.id]
  );

  const handleRefreshGps = () => {
    setGpsRefreshing(true);
    const applyFallback = () => {
      const accuracies = ['9m', '11m', '12m', '14m'];
      const pick = accuracies[Math.floor(Math.random() * accuracies.length)];
      setGpsAccuracy(pick);
      setDotCoords({
        x: 42 + Math.floor(Math.random() * 18),
        y: 38 + Math.floor(Math.random() * 18),
      });
      setGpsUpdated(`Refreshed ${currentTimeStr()}`);
      setGpsRefreshing(false);
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const latVal = pos.coords.latitude;
          const lngVal = pos.coords.longitude;
          const latStr = `${Math.abs(latVal).toFixed(4)}° ${latVal >= 0 ? 'N' : 'S'}`;
          const lngStr = `${Math.abs(lngVal).toFixed(4)}° ${lngVal >= 0 ? 'E' : 'W'}`;
          const acc = Math.max(5, Math.min(45, Math.round(pos.coords.accuracy || 12)));
          setGpsCoords(`${latStr}, ${lngStr}`);
          setGpsAccuracy(`${acc}m`);
          setDotCoords({ x: 52, y: 44 });
          setGpsUpdated(`Refreshed ${currentTimeStr()}`);
          setGpsRefreshing(false);
        },
        applyFallback,
        { timeout: 2500 }
      );
    } else {
      applyFallback();
    }
  };

  const handlePrimaryPunch = () => {
    if (employee.locked) return;
    if (employee.status === 'out') {
      setElapsedSeconds(0);
      onClockIn(employee, `${gpsAccuracy} GPS`);
    } else {
      onClockOut(employee, formatShortHours(elapsedSeconds));
    }
  };

  const shiftTitle = employee.schedule.split('•')[0]?.trim() || 'Morning Shift';
  const shiftHoursWindow = employee.schedule.split('•')[1]?.trim() || '08:30 – 17:00';
  const radiusMeters = matchedZone?.radiusMeters ?? 150;
  const punchCount = employeeLogs.length;

  return (
    <div className="min-h-[calc(100vh-44px)] w-full max-w-md mx-auto flex flex-col bg-light-surface border-x border-light-outline-variant/40">
      {/* Top App Header */}
      <header className="sticky top-11 z-20 bg-light-surface border-b border-light-outline-variant px-page-margin py-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="font-headline text-label-lg">{employee.initials}</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-title-md text-light-on-surface truncate">
                {employee.name}
              </span>
              <span className="font-body text-label-md text-light-on-surface-variant truncate">
                {employee.branch} • {employee.role.split('•')[0]?.trim() || 'Field Ops'}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-gutter-xs shrink-0">
            <span className="font-mono text-mono-sm text-light-on-surface-variant bg-light-surface-container-low border border-light-outline-variant rounded-sm px-gutter-sm py-gutter-xs tabular-nums">
              Dec 13
            </span>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 px-page-margin pt-gutter-md pb-24 flex flex-col gap-gutter-md">
        {activeTab === 'checkin' && (
          <>
            {/* Split Location Map / Geofence Verification Banner */}
            <section aria-label="Location verification">
              <article className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md overflow-hidden flex flex-col">
                <div className="relative bg-light-surface-container-low border-b border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md">
                  <GeofenceRadar
                    insideZone={!employee.locked}
                    dotX={dotCoords.x}
                    dotY={dotCoords.y}
                  />

                  <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-xs">
                      <span
                        role="status"
                        className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs ${
                          employee.locked
                            ? 'bg-light-error-container text-light-on-error-container'
                            : 'bg-success-container text-on-success-container'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined material-symbols-filled text-[14px]"
                          aria-hidden="true"
                        >
                          {employee.locked ? 'lock' : 'check_circle'}
                        </span>
                        <span className="font-label text-label-md whitespace-nowrap">
                          {employee.locked ? 'ID Locked' : 'Inside HQ Zone'}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={handleRefreshGps}
                        aria-label="Refresh GPS location"
                        className="inline-flex items-center justify-center bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-sm w-9 h-9 shrink-0 transition-colors duration-state-change"
                      >
                        <span
                          className={`material-symbols-outlined text-[18px] ${
                            gpsRefreshing ? 'animate-spin' : ''
                          }`}
                          aria-hidden="true"
                        >
                          my_location
                        </span>
                      </button>
                    </div>

                    <h1 className="font-headline text-title-lg text-light-on-surface truncate">
                      {employee.zone}
                    </h1>
                    <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {gpsAccuracy} accuracy • {radiusMeters}m radius
                    </p>
                  </div>
                </div>

                <div className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm bg-light-surface-container-lowest">
                  <div className="flex items-center gap-gutter-xs min-w-0">
                    <span
                      className="material-symbols-outlined text-[16px] text-light-primary shrink-0"
                      aria-hidden="true"
                    >
                      location_on
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums truncate">
                      {gpsCoords}
                    </span>
                  </div>
                  <span className="font-label text-label-md text-light-on-surface-variant shrink-0">
                    {gpsUpdated}
                  </span>
                </div>
              </article>
            </section>

            {/* Primary Check-In Action Card */}
            <section aria-label="Daily shift check-in">
              <article className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
                <header className="flex items-start justify-between gap-gutter-sm">
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      {shiftTitle}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                      Scheduled {shiftHoursWindow} • 8h 30m
                    </p>
                  </div>
                  <EmployeeStatusBadge
                    status={employee.status}
                    locked={employee.locked}
                  />
                </header>

                <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex items-center justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Active Shift Time
                    </span>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {formatDuration(elapsedSeconds)}
                    </span>
                  </div>
                  <div className="flex flex-col items-end gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Clocked In
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {employee.clockIn}
                    </span>
                  </div>
                </div>

                <footer className="flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    disabled={employee.locked}
                    onClick={handlePrimaryPunch}
                    className={`w-full inline-flex items-center justify-center gap-gutter-sm rounded-md px-gutter-lg py-gutter-sm min-h-[48px] transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      employee.locked
                        ? 'bg-light-surface-container text-light-on-surface-variant cursor-not-allowed'
                        : employee.status === 'out'
                        ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-light-primary'
                        : 'bg-light-secondary text-light-on-secondary hover:bg-light-secondary-container focus-visible:outline-light-secondary'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-[20px]"
                      aria-hidden="true"
                    >
                      {employee.locked
                        ? 'lock'
                        : employee.status === 'out'
                        ? 'login'
                        : 'logout'}
                    </span>
                    <span className="font-label text-label-lg whitespace-nowrap">
                      {employee.locked
                        ? 'Employee ID Locked by Admin'
                        : employee.status === 'out'
                        ? 'Clock In Now'
                        : 'Clock Out'}
                    </span>
                  </button>

                  {!employee.locked && employee.status !== 'out' && (
                    <button
                      type="button"
                      onClick={() => onToggleBreak(employee)}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-md px-gutter-md py-gutter-sm min-h-[44px] transition-colors duration-state-change"
                    >
                      <span
                        className="material-symbols-outlined text-[18px]"
                        aria-hidden="true"
                      >
                        {employee.status === 'break' ? 'play_arrow' : 'coffee'}
                      </span>
                      <span className="font-label text-label-lg whitespace-nowrap">
                        {employee.status === 'break'
                          ? 'Resume Shift'
                          : 'Take Break'}
                      </span>
                    </button>
                  )}
                </footer>
              </article>
            </section>

            {/* Expandable Today's Attendance Log */}
            <section aria-label="Today's attendance log">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLogExpanded((v) => !v)}
                  aria-expanded={logExpanded}
                  className="w-full text-left p-gutter-md flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change"
                >
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-headline text-title-lg text-light-on-surface">
                      Today&apos;s Attendance Log
                    </h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {punchCount === 1
                        ? '1 scheduled entry • Ready to clock in'
                        : `${punchCount} entries recorded today`}
                    </p>
                  </div>
                  <span
                    className="material-symbols-outlined text-light-on-surface-variant"
                    aria-hidden="true"
                  >
                    {logExpanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {logExpanded && (
                  <div className="border-t border-light-outline-variant divide-y divide-light-outline-variant">
                    {employeeLogs.length === 0 ? (
                      <div className="px-gutter-md py-gutter-md font-body text-body-md text-light-on-surface-variant">
                        No punches recorded today.
                      </div>
                    ) : (
                      employeeLogs.map((entry) => (
                        <div
                          key={entry.id}
                          className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                        >
                          <div className="flex items-center gap-gutter-sm min-w-0">
                            <span
                              className="material-symbols-outlined text-[18px] text-light-primary shrink-0"
                              aria-hidden="true"
                            >
                              {entry.icon}
                            </span>
                            <div className="flex flex-col min-w-0">
                              <span className="font-body text-body-md text-light-on-surface truncate">
                                {entry.title}
                              </span>
                              <span className="font-body text-label-md text-light-on-surface-variant truncate">
                                {entry.detail}
                              </span>
                            </div>
                          </div>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                            {entry.timeStr}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {activeTab === 'history' && (
          <section aria-label="Employee shift history" className="flex flex-col gap-gutter-md">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
              <div className="px-gutter-md py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Recent Shift History
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Last 5 shifts
                </span>
              </div>
              <div className="divide-y divide-light-outline-variant">
                {(employee.history || [
                  {
                    date: 'Sun, Dec 13',
                    zone: `${employee.zone} (${employee.accuracy})`,
                    clockIn: employee.clockIn,
                    clockOut: '--:--',
                    totalHours: employee.hours,
                    status: employee.status === 'in' ? 'Active' : 'On Time',
                  },
                ]).map((row) => (
                  <div
                    key={row.date}
                    className="px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {row.date}
                      </span>
                      <span className="font-body text-label-md text-light-on-surface-variant truncate">
                        {row.zone}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-gutter-xs shrink-0">
                      <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {row.clockIn} – {row.clockOut}
                      </span>
                      <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                        {row.totalHours} • {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'schedule' && (
          <section aria-label="Assigned shift schedule" className="flex flex-col gap-gutter-md">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  Weekly Shift Roster
                </h2>
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Dec 07 – Dec 13
                </span>
              </div>
              <div className="divide-y divide-light-outline-variant border-t border-light-outline-variant">
                {shifts.map((shift) => (
                  <div
                    key={shift.id}
                    className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col gap-gutter-xs min-w-0">
                      <span className="font-headline text-title-md text-light-on-surface truncate">
                        {shift.name}
                      </span>
                      <span className="font-body text-label-md text-light-on-surface-variant truncate">
                        {shift.zone} • {shift.branch}
                      </span>
                    </div>
                    <div className="flex flex-col items-end shrink-0">
                      <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {shift.startTime} – {shift.endTime}
                      </span>
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        {shift.durationLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeTab === 'profile' && (
          <section aria-label="Employee profile" className="flex flex-col gap-gutter-md">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <div className="w-14 h-14 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                  <span className="font-headline text-title-lg">
                    {employee.initials}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <h2 className="font-headline text-title-lg text-light-on-surface truncate">
                    {employee.name}
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant truncate">
                    {employee.role}
                  </p>
                </div>
              </div>

              <div className="border-t border-light-outline-variant pt-gutter-sm flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-light-on-surface-variant">Employee ID</span>
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {employee.id}
                  </span>
                </div>
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-light-on-surface-variant">Email</span>
                  <span className="text-light-on-surface truncate max-w-[220px]">
                    {employee.email}
                  </span>
                </div>
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-light-on-surface-variant">Device</span>
                  <span className="font-mono text-mono-sm text-light-on-surface truncate max-w-[220px]">
                    {employee.device}
                  </span>
                </div>
                <div className="flex items-center justify-between text-body-md">
                  <span className="text-light-on-surface-variant">Assigned Zone</span>
                  <span className="text-light-on-surface">{employee.zone}</span>
                </div>
              </div>

              <div className="border-t border-light-outline-variant pt-gutter-sm flex flex-col gap-gutter-xs">
                <label
                  htmlFor="active-employee-select"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Switch Active Employee Session
                </label>
                <select
                  id="active-employee-select"
                  value={employee.id}
                  onChange={(e) => onSelectEmployeeId(e.target.value)}
                  className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.id})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={onSwitchToAdmin}
                className="w-full inline-flex items-center justify-center gap-gutter-sm bg-light-surface-container-low text-light-primary border border-light-outline-variant hover:bg-light-surface-container rounded-md px-gutter-md py-gutter-sm min-h-[44px] font-label text-label-lg transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  admin_panel_settings
                </span>
                <span>Open Manager Admin</span>
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Fixed 4-Tab Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-30 max-w-md mx-auto bg-light-surface-container-lowest border-t border-light-outline-variant"
      >
        <div className="grid grid-cols-4 items-center">
          {(
            [
              { id: 'checkin', label: 'Check In', icon: 'where_to_vote' },
              { id: 'history', label: 'History', icon: 'history' },
              { id: 'schedule', label: 'Schedule', icon: 'calendar_today' },
              { id: 'profile', label: 'Profile', icon: 'person' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-gutter-xs py-gutter-sm transition-colors duration-state-change ${
                  active
                    ? 'text-light-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    active ? 'material-symbols-filled' : ''
                  }`}
                  aria-hidden="true"
                >
                  {tab.icon}
                </span>
                <span className="font-label text-label-md whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
