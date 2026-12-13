import React, { useMemo, useState } from 'react';
import type {
  AdminSection,
  Employee,
  LocationZone,
  ShiftSchedule,
} from '../types';
import { FIELD_LIMITS } from '../types';
import { EmployeeProfileDetail } from './EmployeeProfileDetail';
import { GeofenceRadar } from './GeofenceRadar';
import { EmployeeStatusBadge } from './StatusBadge';

interface ManagerAdminViewProps {
  employees: Employee[];
  zones: LocationZone[];
  shifts: ShiftSchedule[];
  selectedEmployeeId: string | null;
  onSelectEmployee: (id: string | null) => void;
  onAddEmployee: (payload: {
    name: string;
    id: string;
    role: string;
    zone: string;
  }) => void;
  onToggleLock: (employee: Employee) => void;
  onRemoveEmployee: (employee: Employee) => void;
  onAddZone: (zone: Omit<LocationZone, 'id' | 'docId'>) => void;
  onToggleZoneActive: (zone: LocationZone) => void;
  onUpdateZoneRadius: (zone: LocationZone, radiusMeters: number) => void;
}

export const ManagerAdminView: React.FC<ManagerAdminViewProps> = ({
  employees,
  zones,
  shifts,
  selectedEmployeeId,
  onSelectEmployee,
  onAddEmployee,
  onToggleLock,
  onRemoveEmployee,
  onAddZone,
  onToggleZoneActive,
  onUpdateZoneRadius,
}) => {
  const [activeSection, setActiveSection] = useState<AdminSection>('attendance');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'locked'>('all');

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empId, setEmpId] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empZone, setEmpZone] = useState(zones[0]?.name || 'HQ Northgate Zone');

  const [addZoneModalOpen, setAddZoneModalOpen] = useState(false);
  const [zoneName, setZoneName] = useState('');
  const [zoneBranch, setZoneBranch] = useState('');
  const [zoneRadius, setZoneRadius] = useState(150);
  const [zoneLat, setZoneLat] = useState('37.7812° N');
  const [zoneLng, setZoneLng] = useState('122.4018° W');

  const selectedEmployee = useMemo(
    () => employees.find((e) => e.id === selectedEmployeeId) || null,
    [employees, selectedEmployeeId]
  );

  const metrics = useMemo(() => {
    const total = employees.length;
    const checkedIn = employees.filter((e) => !e.locked && e.status === 'in').length;
    const offOrBreak = employees.filter(
      (e) => !e.locked && (e.status === 'break' || e.status === 'out')
    ).length;
    const locked = employees.filter((e) => e.locked).length;
    return { total, checkedIn, offOrBreak, locked };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((emp) => {
      let matchesFilter = true;
      if (statusFilter === 'in') matchesFilter = !emp.locked && emp.status === 'in';
      if (statusFilter === 'locked') matchesFilter = emp.locked;

      const matchesSearch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.zone.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [employees, searchQuery, statusFilter]);

  const handleAddEmployeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim() || !empId.trim()) return;
    onAddEmployee({
      name: empName.trim().slice(0, FIELD_LIMITS.nameMax),
      id: empId.trim().toUpperCase().slice(0, FIELD_LIMITS.idMax),
      role: empRole.trim().slice(0, FIELD_LIMITS.roleMax) || 'Staff',
      zone: empZone,
    });
    setEmpName('');
    setEmpId('');
    setEmpRole('');
    setAddModalOpen(false);
  };

  const handleAddZoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim() || !zoneBranch.trim()) return;
    onAddZone({
      name: zoneName.trim().slice(0, FIELD_LIMITS.zoneMax),
      branch: zoneBranch.trim().slice(0, FIELD_LIMITS.branchMax),
      radiusMeters: Math.min(5000, Math.max(25, Number(zoneRadius) || 150)),
      lat: zoneLat.trim().slice(0, 32),
      lng: zoneLng.trim().slice(0, 32),
      active: true,
    });
    setZoneName('');
    setZoneBranch('');
    setZoneRadius(150);
    setAddZoneModalOpen(false);
  };

  const handleExportCsv = () => {
    const headers = ['Employee ID', 'Name', 'Role', 'Zone', 'Clock In', 'Hours', 'Status', 'Locked'];
    const rows = employees.map((emp) => [
      emp.id,
      emp.name,
      emp.role,
      emp.zone,
      emp.clockIn,
      emp.hours,
      emp.locked ? 'ID Locked' : emp.status,
      String(emp.locked),
    ]);
    const csv = [headers, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'geoshift-attendance-2026-12-13.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-[calc(100vh-44px)] w-full flex flex-col lg:flex-row bg-light-surface">
      {/* Persistent Left Sidebar (Desktop) */}
      <aside className="w-full lg:w-64 shrink-0 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between min-h-0 lg:min-h-[calc(100vh-44px)]">
        <div className="p-gutter-md flex flex-col gap-gutter-lg">
          {/* Brand Mark */}
          <div className="flex items-center gap-gutter-sm px-gutter-xs">
            <div className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                where_to_vote
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-light-on-surface">
                GeoShift
              </span>
              <span className="font-label text-label-md text-light-on-surface-variant">
                Manager Admin
              </span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Admin navigation"
            className="flex flex-row lg:flex-col gap-gutter-xs overflow-x-auto"
          >
            {(
              [
                { id: 'attendance', label: 'Attendance & Staff', icon: 'group' },
                { id: 'zones', label: 'Location Zones', icon: 'location_on' },
                { id: 'schedules', label: 'Shift Schedules', icon: 'calendar_today' },
                { id: 'reports', label: 'Reports', icon: 'bar_chart' },
              ] as const
            ).map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.id);
                    onSelectEmployee(null);
                  }}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`flex items-center gap-gutter-sm px-gutter-sm py-gutter-sm rounded-md shrink-0 whitespace-nowrap transition-colors duration-state-change text-left ${
                    isCurrent
                      ? 'bg-light-surface-container-low text-light-primary border border-light-outline-variant'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface border border-transparent'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      isCurrent ? 'material-symbols-filled' : ''
                    }`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-lg">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Manager Profile Footer */}
        <div className="hidden lg:flex items-center gap-gutter-sm p-gutter-md border-t border-light-outline-variant">
          <div className="w-9 h-9 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant flex items-center justify-center shrink-0">
            <span className="font-headline text-label-md">MV</span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-body text-label-lg text-light-on-surface truncate">
              Marcus Vance
            </span>
            <span className="font-body text-label-md text-light-on-surface-variant truncate">
              Operations Lead
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      {selectedEmployee ? (
        <EmployeeProfileDetail
          employee={selectedEmployee}
          zones={zones}
          onBack={() => onSelectEmployee(null)}
          onToggleLock={onToggleLock}
          onRemove={(emp) => {
            onRemoveEmployee(emp);
            onSelectEmployee(null);
          }}
        />
      ) : (
        <div className="flex-1 min-w-0 flex flex-col">
          {activeSection === 'attendance' && (
            <>
              {/* Top Header */}
              <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Employee Attendance &amp; Records
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Sunday, Dec 13, 2026 • Live geofence check-ins across all branches
                  </p>
                </div>

                <div className="flex items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary rounded-md px-gutter-md py-gutter-sm min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      person_add
                    </span>
                    <span className="font-label text-label-lg">Add Employee</span>
                  </button>
                </div>
              </header>

              <main className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
                {/* Summary Metrics Grid */}
                <section
                  aria-label="Attendance summary"
                  className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch"
                >
                  <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Total Employees
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                        groups
                      </span>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {metrics.total}
                    </span>
                  </article>

                  <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Checked In (In Zone)
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
                        check_circle
                      </span>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {metrics.checkedIn}
                    </span>
                  </article>

                  <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        On Break / Off Duty
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
                        schedule
                      </span>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {metrics.offOrBreak}
                    </span>
                  </article>

                  <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-gutter-sm">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-md text-light-on-surface-variant">
                        Locked IDs
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-light-error" aria-hidden="true">
                        lock
                      </span>
                    </div>
                    <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {metrics.locked}
                    </span>
                  </article>
                </section>

                {/* Search & Filter Toolbar */}
                <section
                  aria-label="Filter employee records"
                  className="flex flex-wrap items-center justify-between gap-gutter-md"
                >
                  <div className="relative flex-1 min-w-[240px] max-w-md">
                    <span
                      className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, ID, or zone..."
                      aria-label="Search employees"
                      className="w-full bg-light-surface-container-lowest text-light-on-surface placeholder:text-light-on-surface-variant border border-light-outline-variant rounded-md pl-10 pr-gutter-md py-gutter-sm font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-gutter-xs" role="group" aria-label="Status filter">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'in', label: 'Checked In' },
                        { id: 'locked', label: 'Locked IDs' },
                      ] as const
                    ).map((filter) => {
                      const active = statusFilter === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() => setStatusFilter(filter.id)}
                          className={`rounded-full px-gutter-md py-gutter-xs font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-light-primary text-light-on-primary'
                              : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                          }`}
                        >
                          {filter.label}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Employee Attendance & Management Table */}
                <section aria-label="All employees record">
                  <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                              Employee
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                              Employee ID
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                              Verified Location
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                              Clock In / Hours
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                              Status
                            </th>
                            <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                              Admin Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-light-outline-variant">
                          {filteredEmployees.map((emp) => (
                            <tr
                              key={emp.id}
                              className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                            >
                              <td className="px-gutter-md py-gutter-sm">
                                <button
                                  type="button"
                                  onClick={() => onSelectEmployee(emp.id)}
                                  className="flex items-center gap-gutter-sm text-left group"
                                >
                                  <div className="w-9 h-9 rounded-full bg-light-surface-container text-light-on-surface border border-light-outline-variant flex items-center justify-center shrink-0">
                                    <span className="font-headline text-label-md">
                                      {emp.initials}
                                    </span>
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="font-body text-title-md text-light-on-surface group-hover:text-light-primary group-hover:underline">
                                      {emp.name}
                                    </span>
                                    <span className="font-body text-label-md text-light-on-surface-variant">
                                      {emp.role}
                                    </span>
                                  </div>
                                </button>
                              </td>
                              <td className="px-gutter-md py-gutter-sm">
                                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                                  {emp.id}
                                </span>
                              </td>
                              <td className="px-gutter-md py-gutter-sm">
                                <div className="flex flex-col">
                                  <span className="font-body text-body-md text-light-on-surface">
                                    {emp.zone}
                                  </span>
                                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                    {emp.accuracy}
                                  </span>
                                </div>
                              </td>
                              <td className="px-gutter-md py-gutter-sm">
                                <div className="flex flex-col">
                                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                                    {emp.clockIn}
                                  </span>
                                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                                    {emp.hours}
                                  </span>
                                </div>
                              </td>
                              <td className="px-gutter-md py-gutter-sm">
                                <EmployeeStatusBadge
                                  status={emp.status}
                                  locked={emp.locked}
                                />
                              </td>
                              <td className="px-gutter-md py-gutter-sm text-right">
                                <div className="inline-flex items-center justify-end gap-gutter-xs">
                                  <button
                                    type="button"
                                    onClick={() => onToggleLock(emp)}
                                    className={`inline-flex items-center gap-gutter-xs rounded-md px-gutter-sm py-gutter-xs font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0 ${
                                      emp.locked
                                        ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                                        : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container'
                                    }`}
                                  >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                      {emp.locked ? 'lock_open' : 'lock'}
                                    </span>
                                    <span>{emp.locked ? 'Unlock ID' : 'Lock ID'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveEmployee(emp)}
                                    aria-label={`Remove ${emp.name}`}
                                    className="inline-flex items-center gap-gutter-xs bg-light-surface-container-lowest text-light-secondary border border-light-outline-variant hover:bg-light-error-container hover:text-light-on-error-container rounded-md px-gutter-sm py-gutter-xs font-label text-label-md transition-colors duration-state-change whitespace-nowrap shrink-0"
                                  >
                                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                      person_remove
                                    </span>
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {filteredEmployees.length === 0 && (
                      <div className="p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                        <span
                          className="material-symbols-outlined text-[32px] text-light-on-surface-variant"
                          aria-hidden="true"
                        >
                          person_search
                        </span>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          No matching employee records found.
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              </main>
            </>
          )}

          {activeSection === 'zones' && (
            <>
              <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Location Zones
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Manage branch geofence perimeters and GPS verification radii
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddZoneModalOpen(true)}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container rounded-md px-gutter-md py-gutter-sm min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    add_location_alt
                  </span>
                  <span className="font-label text-label-lg">Add Zone</span>
                </button>
              </header>

              <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
                  {zones.map((zone) => {
                    const assignedCount = employees.filter(
                      (e) => e.zone === zone.name
                    ).length;
                    return (
                      <article
                        key={zone.id}
                        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-md"
                      >
                        <div className="flex items-start justify-between gap-gutter-sm">
                          <div className="flex flex-col gap-gutter-xs min-w-0">
                            <h2 className="font-headline text-title-lg text-light-on-surface truncate">
                              {zone.name}
                            </h2>
                            <span className="font-body text-body-md text-light-on-surface-variant">
                              {zone.branch} • {assignedCount} assigned
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleZoneActive(zone)}
                            className={`rounded-full px-gutter-sm py-gutter-xs font-label text-label-md whitespace-nowrap shrink-0 ${
                              zone.active
                                ? 'bg-success-container text-on-success-container'
                                : 'bg-light-surface-container text-light-on-surface-variant'
                            }`}
                          >
                            {zone.active ? 'Active' : 'Paused'}
                          </button>
                        </div>

                        <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-gutter-md flex items-center gap-gutter-md">
                          <GeofenceRadar insideZone={zone.active} />
                          <div className="flex flex-col gap-gutter-xs min-w-0">
                            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {zone.lat}
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {zone.lng}
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {zone.radiusMeters}m radius
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
                          <label
                            htmlFor={`radius-${zone.id}`}
                            className="font-label text-label-md text-light-on-surface-variant"
                          >
                            Geofence Radius
                          </label>
                          <select
                            id={`radius-${zone.id}`}
                            value={zone.radiusMeters}
                            onChange={(e) =>
                              onUpdateZoneRadius(zone, Number(e.target.value))
                            }
                            className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-sm px-gutter-sm py-gutter-xs font-mono text-mono-sm"
                          >
                            <option value={100}>100m</option>
                            <option value={120}>120m</option>
                            <option value={150}>150m</option>
                            <option value={200}>200m</option>
                            <option value={300}>300m</option>
                          </select>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </main>
            </>
          )}

          {activeSection === 'schedules' && (
            <>
              <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Shift Schedules
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Standard operating shift windows across active branch zones
                  </p>
                </div>
              </header>

              <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto">
                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Shift Name
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Branch &amp; Zone
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Window
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Duration
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant text-right">
                            Assigned Staff
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {shifts.map((shift) => (
                          <tr key={shift.id}>
                            <td className="px-gutter-md py-gutter-sm font-headline text-title-md text-light-on-surface">
                              {shift.name}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant">
                              {shift.zone} • {shift.branch}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {shift.startTime} – {shift.endTime}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {shift.durationLabel}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-md text-light-on-surface tabular-nums text-right">
                              {shift.assignedCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </main>
            </>
          )}

          {activeSection === 'reports' && (
            <>
              <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <h1 className="font-headline text-headline-lg text-light-on-surface">
                    Attendance Reports
                  </h1>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Verified check-ins and logged shift hours for Dec 07 – Dec 13, 2026
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center justify-center gap-gutter-sm bg-light-primary text-light-on-primary hover:bg-light-primary-container rounded-md px-gutter-md py-gutter-sm min-h-[44px] transition-colors duration-state-change whitespace-nowrap shrink-0"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    download
                  </span>
                  <span className="font-label text-label-lg">Download CSV</span>
                </button>
              </header>

              <main className="flex-1 p-gutter-lg flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  {zones.map((z) => {
                    const zoneStaff = employees.filter((e) => e.zone === z.name);
                    const zoneActive = zoneStaff.filter(
                      (e) => !e.locked && e.status === 'in'
                    ).length;
                    return (
                      <article
                        key={z.id}
                        className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm"
                      >
                        <span className="font-label text-label-md text-light-on-surface-variant">
                          {z.branch}
                        </span>
                        <h2 className="font-headline text-title-lg text-light-on-surface">
                          {z.name}
                        </h2>
                        <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          {zoneActive} / {zoneStaff.length} checked in today
                        </p>
                      </article>
                    );
                  })}
                </div>

                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Employee
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Zone
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Today
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Weekly Total
                          </th>
                          <th className="px-gutter-md py-gutter-sm font-label text-label-md text-light-on-surface-variant">
                            Punctuality
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-light-outline-variant">
                        {employees.map((emp) => (
                          <tr key={emp.id}>
                            <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface">
                              {emp.name} ({emp.id})
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-body text-body-md text-light-on-surface-variant">
                              {emp.zone}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {emp.hours}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {emp.weeklyHours || '36h 45m'}
                            </td>
                            <td className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface tabular-nums">
                              {emp.onTimeRatio || '5 / 5'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </main>
            </>
          )}
        </div>
      )}

      {/* Add Employee Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-surface/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2
                id="modal-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Add New Employee
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md w-9 h-9"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleAddEmployeeSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="emp-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Full Name
                </label>
                <input
                  id="emp-name"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.nameMax}
                  value={empName}
                  onChange={(e) => setEmpName(e.target.value)}
                  placeholder="e.g. Elena Rostova"
                  className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="emp-id"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Employee ID
                  </label>
                  <input
                    id="emp-id"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.idMax}
                    value={empId}
                    onChange={(e) => setEmpId(e.target.value)}
                    placeholder="e.g. EMP-1092"
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-mono text-mono-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="emp-role"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Department / Role
                  </label>
                  <input
                    id="emp-role"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.roleMax}
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value)}
                    placeholder="e.g. Field Ops"
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="emp-zone"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Assigned Geofence Zone
                </label>
                <select
                  id="emp-zone"
                  value={empZone}
                  onChange={(e) => setEmpZone(e.target.value)}
                  className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  {zones.map((z) => (
                    <option key={z.id} value={z.name}>
                      {z.name} ({z.branch})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md px-gutter-md py-gutter-sm min-h-[40px] font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-light-primary text-light-on-primary hover:bg-light-primary-container rounded-md px-gutter-md py-gutter-sm min-h-[40px] font-label text-label-lg"
                >
                  Save Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Zone Modal */}
      {addZoneModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-on-surface/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zone-modal-title"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md w-full max-w-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2
                id="zone-modal-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Add Location Zone
              </h2>
              <button
                type="button"
                onClick={() => setAddZoneModalOpen(false)}
                aria-label="Close modal"
                className="inline-flex items-center justify-center bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md w-9 h-9"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={handleAddZoneSubmit} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="zone-name"
                  className="font-label text-label-md text-light-on-surface"
                >
                  Zone Name
                </label>
                <input
                  id="zone-name"
                  type="text"
                  required
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="e.g. Harbor Logistics Hub"
                  className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md"
                />
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="zone-branch"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Branch Code
                  </label>
                  <input
                    id="zone-branch"
                    type="text"
                    required
                    value={zoneBranch}
                    onChange={(e) => setZoneBranch(e.target.value)}
                    placeholder="e.g. Branch #09"
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-body text-body-md"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="zone-radius"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Radius (m)
                  </label>
                  <input
                    id="zone-radius"
                    type="number"
                    min={25}
                    max={5000}
                    required
                    value={zoneRadius}
                    onChange={(e) => setZoneRadius(Number(e.target.value))}
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-mono text-mono-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="zone-lat"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Latitude
                  </label>
                  <input
                    id="zone-lat"
                    type="text"
                    required
                    value={zoneLat}
                    onChange={(e) => setZoneLat(e.target.value)}
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-mono text-mono-sm"
                  />
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <label
                    htmlFor="zone-lng"
                    className="font-label text-label-md text-light-on-surface"
                  >
                    Longitude
                  </label>
                  <input
                    id="zone-lng"
                    type="text"
                    required
                    value={zoneLng}
                    onChange={(e) => setZoneLng(e.target.value)}
                    className="w-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant rounded-md px-gutter-sm py-gutter-sm font-mono text-mono-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => setAddZoneModalOpen(false)}
                  className="bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low rounded-md px-gutter-md py-gutter-sm min-h-[40px] font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-light-primary text-light-on-primary hover:bg-light-primary-container rounded-md px-gutter-md py-gutter-sm min-h-[40px] font-label text-label-lg"
                >
                  Save Zone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
