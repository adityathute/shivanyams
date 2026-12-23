"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { BarChart } from "shivanya-ui";

type Props = ComponentProps<typeof BarChart>;

// Use the SDK's existing above-bar label layout. Keep the exact original
// labels and values available in a text table when a narrow chart truncates.
export function AdminBarChart({ data = [], ...props }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(1, Math.floor(node.getBoundingClientRect().width)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const chars = Math.max(8, Math.floor((Math.max(width, 260) - 24) / 8));
  const truncated = data.some(row => Array.from(row.label ?? row.name ?? "").length > chars);
  const display = data.map((row) => {
    const label = row.label ?? row.name ?? "";
    const letters = Array.from(label);
    if (letters.length <= chars) return row;
    return { ...row, tooltipLabel: row.tooltipLabel ?? label, label: letters.slice(0, chars - 1).join("") + "…" };
  });
  return <div ref={container} className="admin-sdk-chart">
    <div className="admin-sdk-chart-scroll">
      <BarChart {...props} data={display} direction="horizontal" labelPosition="top"
        padding={{ top: 24, right: 4, bottom: 12, left: 4 }} rowHeight={33} showXAxis />
    </div>
    {truncated && <details className="admin-sdk-chart-details"><summary>Full chart labels and values</summary>
      <dl>{data.map((row, index) => <div key={row.id ?? index}><dt>{row.label ?? row.name ?? ""}</dt>
        <dd>{props.valueFormatter ? props.valueFormatter(row.value ?? 0) : typeof row.value === "number" ? row.value.toLocaleString("en-IN") : row.value ?? 0}</dd></div>)}</dl>
    </details>}
  </div>;
}
