import React from 'react';
import type { Employee, LocationZone } from '../types';
import { GeofenceRadar } from './GeofenceRadar';
import { EmployeeStatusBadge } from './StatusBadge';

interface EmployeeProfileDetailProps {
  employee: Employee;
  zones: LocationZone[];
  onBack: () => void;
  onToggleLock: (employee: Employee) => void;
  onRemove: (employee: Employee) => void;
}

export const EmployeeProfileDetail: React.FC<EmployeeProfileDetailProps> = ({
  employee,
  zones,
  onBack,
  onToggleLock,
  onRemove,
}) => {
  const matchedZone = zones.find((z) => z.name === employee.zone) || zones[0];
  const radius = matchedZone?.radiusMeters ?? 150;
  const coords = matchedZone
    ? `${matchedZone.lat}, ${matchedZone.lng}`
    : '37.7897° N, 122.3972° W';

  const historyRows = employee.history || [
    {
      date: 'Sun, Dec 13',
      zone: `${employee.zone} (${employee.accuracy === '--' ? '12m' : employee.accuracy.replace(' GPS', '')})`,
      clockIn: employee.clockIn,
      clockOut: employee.status === 'out' ? '17:00' : '--:--',
      totalHours: employee.hours,
      status: employee.status === 'in' ? 'Active' : employee.status === 'break' ? 'On Break' : 'On Time',
    },
    {
      date: 'Sat, Dec 12',
      zone: `${employee.zone} (10m)`,
      clockIn: '08:29',
      clockOut: '17:04',
      totalHours: '8h 35m',
      status: 'On Time',
    },
    {
      date: 'Fri, Dec 11',
      zone: `${employee.zone} (15m)`,
      clockIn: '08:25',
      clockOut: '17:01',
      totalHours: '8h 36m',
      status: 'On Time',
    },
    {
      date: 'Thu, Dec 10',
      zone: `${employee.zone} (11m)`,
      clockIn: '08:30',
      clockOut: '16:58',
      totalHours: '8h 28m',
      status: 'On Time',
    },
    {
      date: 'Wed, Dec 09',
      zone: `${employee.zone} (14m)`,
      clockIn: '08:27',
      clockOut: '17:00',
      totalHours: '8h 33m',
      status: 'On Time',
    },
  ];

  const roleTitle = employee.role.includes('•')
    ? `${employee.role.split('•')[0].trim()} Specialist • ${employee.branch}`
    : employee.role;

  return (
    <div className="flex-1 min-w-0 flex flex-col">
      {/* Contextual Detail Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Attendance & Records"
            className="inline-flex items-center justify-center bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md w-10 h-10 transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Employee Profile
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Attendance &amp; Staff / {employee.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleLock(employee)}
          className={`inline-flex items-center justify-center gap-gutter-sm rounded-md px-gutter-md py-gutter-sm min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0 ${
            employee.locked
              ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
              : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {employee.locked ? 'lock_open' : 'lock'}
          </span>
          <span className="font-label text-label-lg">
            {employee.locked ? 'Unlock ID' : 'Lock ID'}
          </span>
        </button>
      </header>

      <main className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
        {/* Profile Overview Card */}
        <section aria-label="Employee identity and status">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg">
            <div className="flex items-center gap-gutter-md">
              <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <span className="font-headline text-headline-md">
                  {employee.initials}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    {employee.name}
                  </h2>
                  <EmployeeStatusBadge
                    status={employee.status}
                    locked={employee.locked}
                  />
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {roleTitle}
                </p>
                <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    ID: {employee.id}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {employee.email}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {employee.phone}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onRemove(employee)}
                className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest text-light-secondary border border-light-outline-variant hover:bg-light-error-container hover:text-light-on-error-container rounded-md px-gutter-md py-gutter-sm min-h-[40px] font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  person_remove
                </span>
                <span>Remove Employee</span>
              </button>
            </div>
          </article>
        </section>

        {/* 2-Column Detail Grid: Geofence Location & Weekly Summary */}
        <section
          aria-label="Location and weekly attendance summary"
          className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch"
        >
          {/* Assigned Geofence & Live Location Card */}
          <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-lg text-light-on-surface">
                Assigned Geofence &amp; GPS
              </h3>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {radius}m radius
              </span>
            </div>

            <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md">
              <GeofenceRadar insideZone={!employee.locked} />
              <div className="flex flex-col gap-gutter-xs min-w-0">
                <span className="font-headline text-title-md text-light-on-surface truncate">
                  {employee.zone}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {coords}
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant">
                  {employee.locked
                    ? 'ID locked • Geofence check-in suspended'
                    : `${employee.accuracy === '--' ? '12m GPS' : employee.accuracy} accuracy • Verified at ${employee.clockIn === '--:--' ? '08:28' : employee.clockIn}`}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-light-on-surface-variant pt-gutter-xs border-t border-light-outline-variant gap-gutter-sm">
              <span className="font-label text-label-md">Registered Device</span>
              <span className="font-mono text-mono-sm text-light-on-surface truncate">
                {employee.device}
              </span>
            </div>
          </article>

          {/* Weekly Attendance Summary Card */}
          <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-lg text-light-on-surface">
                This Week&apos;s Summary
              </h3>
              <span className="font-body text-label-md text-light-on-surface-variant">
                Dec 07 – Dec 13
              </span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Hours Logged
                </span>
                <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {employee.weeklyHours || '36h 45m'}
                </span>
              </div>
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  On-Time
                </span>
                <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {employee.onTimeRatio || '5 / 5'}
                </span>
              </div>
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-sm flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Missed
                </span>
                <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {employee.missedShifts ?? 0}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-light-on-surface-variant pt-gutter-xs border-t border-light-outline-variant gap-gutter-sm">
              <span className="font-label text-label-md">Assigned Schedule</span>
              <span className="font-mono text-mono-sm text-light-on-surface tabular-nums truncate">
                {employee.schedule}
              </span>
            </div>
          </article>
        </section>

        {/* Recent Attendance History Table */}
        <section aria-label="Recent attendance history">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
            <div className="px-gutter-md py-gutter-md border-b border-light-outline-variant flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-lg text-light-on-surface">
                Recent Attendance History
              </h3>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Last 5 shifts
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Date
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Verified Zone
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Clock In
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Clock Out
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Total Hours
                    </th>
                    <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {historyRows.map((row) => (
                    <tr key={row.date}>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {row.date}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface">
                        {row.zone}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {row.clockIn}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {row.clockOut}
                      </td>
                      <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                        {row.totalHours}
                      </td>
                      <td className="px-gutter-md py-gutter-sm">
                        <span
                          className={`inline-flex items-center gap-gutter-xs rounded-full px-gutter-sm py-gutter-xs font-label text-label-md whitespace-nowrap ${
                            row.status === 'Active'
                              ? 'bg-success-container text-on-success-container'
                              : row.status === 'On Break'
                              ? 'bg-warning-container text-on-warning-container'
                              : 'bg-light-surface-container text-light-on-surface-variant'
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
