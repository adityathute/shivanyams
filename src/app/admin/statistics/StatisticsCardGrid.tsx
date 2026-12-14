"use client";

import { Children, isValidElement, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { statisticsGridRows } from "./statistics-grid-layout";

export function StatisticsCardGrid({ children, className, label }: { children: ReactNode; className: string; label: string }) {
  const root = useRef<HTMLElement>(null);
  const [size, setSize] = useState({ width: 0, gap: 12 });
  const cards = Children.toArray(children);
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      const width = Math.floor(node.clientWidth);
      const gap = Number.parseFloat(getComputedStyle(node).columnGap) || 0;
      setSize(previous => previous.width === width && previous.gap === gap ? previous : { width, gap });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const rows = size.width > 0 ? statisticsGridRows(cards.length, size.width, size.gap) : [];
  const widths = rows.flatMap(columns => Array.from({ length: columns }, () =>
    `calc(${100 / columns}% - ${size.gap * (columns - 1) / columns + 0.02}px)`));
  return <section ref={root} className={className + " statistics-balanced-grid" + (rows.length ? " statistics-balanced-ready" : "")} aria-label={label}>
    {cards.map((card, i) => <div key={isValidElement(card) && card.key != null ? card.key : i}
      className="statistics-card-slot" style={widths[i] ? { "--stats-card-basis": widths[i] } as CSSProperties : undefined}>{card}</div>)}
  </section>;
}
