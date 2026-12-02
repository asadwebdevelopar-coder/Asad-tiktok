import React, { useState } from 'react';

interface DataPoint {
  date: string;
  views: number;
  profile: number;
  likes: number;
}

export function InteractiveMetricChart({
  data,
  metricKey = 'views',
}: {
  data: DataPoint[];
  metricKey: 'views' | 'profile' | 'likes';
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const width = 760;
  const height = 210;
  const padL = 36;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const values = data.map((d) => d[metricKey]);
  const rawMax = Math.max(...values, 10);
  const maxVal = Math.ceil((rawMax * 1.15) / 100) * 100 || 100;

  const points = data.map((d, i) => {
    const x = padL + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
    const y = padT + plotH - (d[metricKey] / maxVal) * plotH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${padT + plotH} L ${points[0].x.toFixed(1)} ${padT + plotH} Z`
      : '';

  const yTicks = [0, Math.round(maxVal / 3), Math.round((maxVal * 2) / 3), maxVal];

  return (
    <div className="relative w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52 select-none">
        <defs>
          <linearGradient id="studioAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => {
          const y = padT + plotH - (tick / maxVal) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                className="text-zinc-200 dark:text-zinc-800"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-zinc-400 text-[10px] font-mono"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#studioAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => (
          <g key={p.date}>
            <text
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-zinc-400 text-[10px] font-mono"
            >
              {p.date}
            </text>
            {hoverIdx === idx && (
              <line
                x1={p.x}
                y1={padT}
                x2={p.x}
                y2={padT + plotH}
                stroke="#3B82F6"
                strokeOpacity="0.4"
                strokeDasharray="3 3"
              />
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === idx ? 5.5 : 3.5}
              fill="#FFFFFF"
              stroke="#3B82F6"
              strokeWidth="2.5"
            />
            <rect
              x={p.x - 24}
              y={padT}
              width={48}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            />
          </g>
        ))}
      </svg>

      {hoverIdx !== null && points[hoverIdx] && (
        <div
          className="absolute top-2 pointer-events-none px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-xs shadow-lg border border-white/10"
          style={{
            left: `${Math.min(82, Math.max(8, (points[hoverIdx].x / width) * 100))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <p className="text-[11px] text-zinc-400">{points[hoverIdx].date}</p>
          <p className="font-mono font-bold tabular-nums">{points[hoverIdx][metricKey]}</p>
        </div>
      )}
    </div>
  );
}
