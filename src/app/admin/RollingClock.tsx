"use client";

/** A clock is not a decimal counter: roll each changed digit, including 59 -> 00. */
export function RollingClock({ value }: { value: string }) {
  return <span className="command-clock-roll" aria-label={value}>
    {Array.from(value, (digit, index) => digit === ":" ? <span key={index} aria-hidden="true">:</span>
      : <span className="command-clock-digit" key={index} aria-hidden="true"><span key={digit}>{digit}</span></span>)}
  </span>;
}
