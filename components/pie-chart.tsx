"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

export interface PieSlice {
  id: string;
  label: string;
  value: number;
  color: string;
  displayValue?: string;
}

interface PieChartCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  slices: PieSlice[];
  headerRight?: ReactNode;
  valueFormatter?: (value: number) => string;
  emptyLabel?: string;
}

interface ComputedWedge {
  slice: PieSlice;
  pct: number;
  path: string;
  dx: number;
  dy: number;
  labelX: number;
  labelY: number;
  showInsideLabel: boolean;
  isFullCircle: boolean;
}

const CX = 90;
const CY = 90;
const RADIUS = 70;

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

export function PieChartCard({
  title,
  subtitle,
  badge,
  slices,
  headerRight,
  valueFormatter = (v) => v.toLocaleString(),
  emptyLabel = "No data recorded yet",
}: PieChartCardProps) {
  const total = useMemo(
    () => slices.reduce((sum, s) => sum + Math.max(0, Number(s.value) || 0), 0),
    [slices]
  );

  const positiveSlices = useMemo(
    () => slices.filter((s) => (Number(s.value) || 0) > 0),
    [slices]
  );

  const defaultId = useMemo(() => {
    if (!positiveSlices.length) return slices[0]?.id ?? "";
    const top = [...positiveSlices].sort((a, b) => b.value - a.value)[0];
    return top?.id ?? "";
  }, [positiveSlices, slices]);

  const [activeId, setActiveId] = useState<string>(defaultId);

  useEffect(() => {
    if (!slices.some((s) => s.id === activeId)) {
      setActiveId(defaultId);
    }
  }, [slices, activeId, defaultId]);

  const wedges = useMemo<ComputedWedge[]>(() => {
    if (total <= 0 || !positiveSlices.length) return [];

    if (positiveSlices.length === 1) {
      const only = positiveSlices[0];
      return [
        {
          slice: only,
          pct: 100,
          path: "",
          dx: 0,
          dy: 0,
          labelX: CX,
          labelY: CY,
          showInsideLabel: true,
          isFullCircle: true,
        },
      ];
    }

    let currentAngle = -Math.PI / 2;
    return positiveSlices.map((slice) => {
      const val = Math.max(0, Number(slice.value) || 0);
      const fraction = val / total;
      const angle = fraction * Math.PI * 2;
      const startAngle = currentAngle;
      const endAngle = currentAngle + angle;
      const midAngle = startAngle + angle / 2;
      currentAngle = endAngle;

      const start = polarToCartesian(CX, CY, RADIUS, startAngle);
      const end = polarToCartesian(CX, CY, RADIUS, endAngle);
      const largeArcFlag = angle > Math.PI ? 1 : 0;

      const path = [
        `M ${CX.toFixed(2)} ${CY.toFixed(2)}`,
        `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
        `A ${RADIUS} ${RADIUS} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
        "Z",
      ].join(" ");

      const labelPos = polarToCartesian(CX, CY, RADIUS * 0.62, midAngle);
      return {
        slice,
        pct: Math.round(fraction * 100),
        path,
        dx: Math.cos(midAngle) * 4.5,
        dy: Math.sin(midAngle) * 4.5,
        labelX: labelPos.x,
        labelY: labelPos.y,
        showInsideLabel: fraction >= 0.12,
        isFullCircle: false,
      };
    });
  }, [positiveSlices, total]);

  const activeSlice =
    slices.find((s) => s.id === activeId) ?? positiveSlices[0] ?? slices[0] ?? null;
  const activePct =
    activeSlice && total > 0
      ? Math.round((Math.max(0, Number(activeSlice.value) || 0) / total) * 100)
      : 0;

  return (
    <div className="bento-card flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-ink">{title}</h3>
          {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          {badge && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-brand tabular-nums">
              {badge}
            </span>
          )}
        </div>
      </div>

      {total <= 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-6 text-center">
          <svg viewBox="0 0 180 180" className="h-36 w-36" aria-hidden="true">
            <circle cx={CX} cy={CY} r={RADIUS} fill="#E2E8F0" />
          </svg>
          <p className="text-xs text-slate-400">{emptyLabel}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative shrink-0">
            <svg
              viewBox="0 0 180 180"
              className="h-40 w-40 drop-shadow-[0_6px_16px_rgba(11,31,68,0.10)]"
              role="img"
              aria-label={`${title} pie chart`}
            >
              {wedges.map((w) => {
                const isSelected = activeSlice?.id === w.slice.id;
                const translate = isSelected && !w.isFullCircle ? `translate(${w.dx.toFixed(2)} ${w.dy.toFixed(2)})` : undefined;
                const opacity = activeSlice && !isSelected ? 0.84 : 1;

                return (
                  <g
                    key={w.slice.id}
                    transform={translate}
                    style={{ transition: "transform 200ms ease, opacity 200ms ease", cursor: "pointer" }}
                    opacity={opacity}
                    onMouseEnter={() => setActiveId(w.slice.id)}
                    onClick={() => setActiveId(w.slice.id)}
                  >
                    {w.isFullCircle ? (
                      <circle
                        cx={CX}
                        cy={CY}
                        r={RADIUS}
                        fill={w.slice.color}
                        stroke="#FFFFFF"
                        strokeWidth={2.5}
                      />
                    ) : (
                      <path
                        d={w.path}
                        fill={w.slice.color}
                        stroke="#FFFFFF"
                        strokeWidth={2.5}
                        strokeLinejoin="round"
                      />
                    )}
                    {w.showInsideLabel && (
                      <text
                        x={w.labelX.toFixed(2)}
                        y={w.labelY.toFixed(2)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#FFFFFF"
                        fontSize="11"
                        fontWeight="700"
                        className="pointer-events-none select-none"
                      >
                        {w.pct}%
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="w-full min-w-0 flex-1 space-y-2">
            {activeSlice && (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: activeSlice.color }}
                  />
                  <span className="truncate text-xs font-bold text-ink">{activeSlice.label}</span>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-xs font-extrabold text-navy tabular-nums">
                    {activeSlice.displayValue ?? valueFormatter(activeSlice.value)}
                  </span>
                  <span className="ml-1.5 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-brand ring-1 ring-slate-200/80 tabular-nums">
                    {activePct}%
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1">
              {slices.map((s) => {
                const val = Math.max(0, Number(s.value) || 0);
                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                const isSelected = activeSlice?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onMouseEnter={() => setActiveId(s.id)}
                    onClick={() => setActiveId(s.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                      isSelected ? "bg-blue-50/90 text-navy ring-1 ring-blue-200/80" : "hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className={`truncate ${isSelected ? "font-semibold text-ink" : "text-slate-600"}`}>
                        {s.label}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold text-slate-500 tabular-nums">
                      {s.displayValue ?? valueFormatter(val)} · {pct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
