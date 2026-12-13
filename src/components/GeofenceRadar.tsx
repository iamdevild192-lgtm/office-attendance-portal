import React from 'react';

interface GeofenceRadarProps {
  insideZone?: boolean;
  dotX?: number;
  dotY?: number;
  sizeClass?: string;
}

export const GeofenceRadar: React.FC<GeofenceRadarProps> = ({
  insideZone = true,
  dotX = 56,
  dotY = 42,
  sizeClass = 'w-24 h-24',
}) => {
  const ringFill = insideZone ? '#DCFCE7' : '#FEF3C7';
  const ringStroke = insideZone ? '#15803D' : '#B45309';
  const dotFill = insideZone ? '#15803D' : '#BA1A1A';

  return (
    <div
      className={`relative ${sizeClass} shrink-0 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center overflow-hidden`}
    >
      <svg viewBox="0 0 96 96" className="w-full h-full" aria-hidden="true">
        <path
          d="M0 24 H96 M0 48 H96 M0 72 H96 M24 0 V96 M48 0 V96 M72 0 V96"
          stroke="#DCE2EA"
          strokeWidth="1"
          fill="none"
        />
        <circle
          cx="48"
          cy="48"
          r="32"
          fill={ringFill}
          fillOpacity="0.55"
          stroke={ringStroke}
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <circle cx="48" cy="48" r="4" fill="#1D4ED8" />
        <circle
          cx={dotX}
          cy={dotY}
          r="5"
          fill={dotFill}
          stroke="#FFFFFF"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
};
