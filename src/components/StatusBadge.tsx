import React from 'react';
import type { AttendanceStatus } from '../types';

interface EmployeeStatusBadgeProps {
  status: AttendanceStatus;
  locked: boolean;
}

export const EmployeeStatusBadge: React.FC<EmployeeStatusBadgeProps> = ({
  status,
  locked,
}) => {
  if (locked) {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs bg-light-error-container text-light-on-error-container rounded-full px-gutter-sm py-gutter-xs shrink-0 whitespace-nowrap"
      >
        <span
          className="material-symbols-outlined material-symbols-filled text-[14px]"
          aria-hidden="true"
        >
          lock
        </span>
        <span className="font-label text-label-md">ID Locked</span>
      </span>
    );
  }

  if (status === 'in') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs bg-success-container text-on-success-container rounded-full px-gutter-sm py-gutter-xs shrink-0 whitespace-nowrap"
      >
        <span
          className="material-symbols-outlined material-symbols-filled text-[14px]"
          aria-hidden="true"
        >
          check_circle
        </span>
        <span className="font-label text-label-md">Checked In</span>
      </span>
    );
  }

  if (status === 'break') {
    return (
      <span
        role="status"
        className="inline-flex items-center gap-gutter-xs bg-warning-container text-on-warning-container rounded-full px-gutter-sm py-gutter-xs shrink-0 whitespace-nowrap"
      >
        <span
          className="material-symbols-outlined material-symbols-filled text-[14px]"
          aria-hidden="true"
        >
          coffee
        </span>
        <span className="font-label text-label-md">On Break</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className="inline-flex items-center gap-gutter-xs bg-light-surface-container text-light-on-surface-variant rounded-full px-gutter-sm py-gutter-xs shrink-0 whitespace-nowrap"
    >
      <span className="font-label text-label-md">Checked Out</span>
    </span>
  );
};
