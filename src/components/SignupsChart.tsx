import { useEffect, useRef, useState } from "react";
import { formatDay, formatNumber, plural } from "../lib/format";

interface Props {
  data: { date: string; count: number }[];
}

const HEIGHT = 220;
const TOP = 12;
const BOTTOM = 24;
const LEFT = 32;

/** Axis values from 0 to a round maximum, in whole-number steps. */
function axisTicks(max: number): number[] {
  const rough = Math.max(max, 1) / 4;
  const power = 10 ** Math.max(0, Math.floor(Math.log10(rough)));
  const step = [1, 2, 5, 10].map((n) => n * power).find((n) => n >= rough)!;
  return Array.from({ length: Math.ceil(Math.max(max, 1) / step) + 1 }, (_, i) => i * step);
}

/** A column with rounded top corners, flat on the baseline. */
function column(x: number, y: number, width: number, bottom: number) {
  const r = Math.min(4, width / 2, bottom - y);
  return `M${x} ${bottom}V${y + r}q0 ${-r} ${r} ${-r}h${width - 2 * r}q${r} 0 ${r} ${r}V${bottom}z`;
}

export function SignupsChart({ data }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const ticks = axisTicks(Math.max(...data.map((day) => day.count)));
  const top = ticks[ticks.length - 1];
  const baseline = HEIGHT - BOTTOM;
  const y = (count: number) => baseline - (count / top) * (baseline - TOP);

  const band = Math.max(0, width - LEFT) / data.length;
  const barWidth = Math.max(1, Math.min(24, band - Math.max(2, band * 0.3)));
  const center = (index: number) => LEFT + band * (index + 0.5);

  // Counting back from the last day keeps today labelled at every width.
  const labelEvery = Math.max(1, Math.ceil(64 / band));
  const isLabelled = (index: number) =>
    (data.length - 1 - index) % labelEvery === 0 && center(index) > LEFT + 16;

  const active = hovered === null ? undefined : data[hovered];

  return (
    <div ref={box} className="relative" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          className="block"
          aria-hidden
          onPointerLeave={() => setHovered(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={LEFT}
                x2={width}
                y1={y(tick)}
                y2={y(tick)}
                stroke={tick === 0 ? "var(--line-strong)" : "var(--line)"}
                shapeRendering="crispEdges"
              />
              <text
                x={LEFT - 10}
                y={y(tick) + 4}
                textAnchor="end"
                className="fill-ink-3 text-[11px] tabular-nums"
              >
                {formatNumber(tick)}
              </text>
            </g>
          ))}
          {data.map((day, index) => {
            const isLast = index === data.length - 1;
            return (
              <g key={day.date} onPointerEnter={() => setHovered(index)}>
                {/* The whole column height reacts, not only the bar. */}
                <rect
                  x={LEFT + band * index}
                  y={TOP}
                  width={band}
                  height={baseline - TOP}
                  fill={hovered === index ? "var(--hover)" : "transparent"}
                />
                {day.count > 0 && (
                  <path
                    d={column(center(index) - barWidth / 2, y(day.count), barWidth, baseline)}
                    fill="var(--accent)"
                  />
                )}
                {isLabelled(index) && (
                  <text
                    x={isLast && band < 48 ? width : center(index)}
                    y={HEIGHT - 6}
                    textAnchor={isLast && band < 48 ? "end" : "middle"}
                    className="fill-ink-3 text-[11px]"
                  >
                    {formatDay(day.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}

      {active && (
        <div
          className="pointer-events-none absolute -top-6 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-raised px-2.5 py-1.5 shadow-overlay"
          style={{ left: Math.min(Math.max(center(hovered!), LEFT + 60), width - 70) }}
        >
          <span className="font-medium">{plural(active.count, "signup")}</span>
          <span className="ml-2 text-ink-3">{formatDay(active.date)}</span>
        </div>
      )}

      {/* On the table itself, sr-only doesn't work: tables grow to fit their rows. */}
      <div className="sr-only">
        <table>
          <caption>Signups per day</caption>
          <tbody>
            {data.map((day) => (
              <tr key={day.date}>
                <th scope="row">{formatDay(day.date)}</th>
                <td>{day.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
