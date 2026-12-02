/* File Location: shivanyams/src/components/tools/calculators/age/AgeCalculator.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age calculator retains calculation and translations; optional embedded heading and adaptive date row; SDK Input/Button (2), app-local ToolIcon (1); AgeCalculator.css and shared utilities.css. Browser checks pending.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { titles } from "../../utilities";
import { calendarAge } from "./calculateAge";
import { ToolIcon } from "../../icons";
import "../../utilities.css";
import "./AgeCalculator.css";

export function AgeCalculator({ titleId, showTitle = true }: { titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const index = language === "mr" ? 1 : language === "hi" ? 2 : 0;
  const t = (...labels: string[]) => labels[index];
  const [birth, setBirth] = useState("");
  const [asOf, setAsOf] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  });
  const [result, setResult] = useState<number[] | null>(null);
  const [error, setError] = useState("");

  function clear() {
    setResult(null);
    setError("");
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    try {
      setResult(calendarAge(birth, asOf));
    } catch {
      setError(t("Enter valid dates. Birth must come first.", "वैध तारखा निवडा. जन्मतारीख आधी असावी.", "मान्य तिथियाँ चुनें। जन्मतिथि पहले होनी चाहिए।"));
    }
  }

  return (
    <section className="utility-work panel">
      {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey="age" />{titles.age[index]}</h2>}
      <form onSubmit={calculate}>
        <div className="utility-age-date-grid">
          <Input type="date" label={t("Date of birth", "जन्मतारीख", "जन्मतिथि")}
            required value={birth} onChange={(event) => { setBirth(event.target.value); clear(); }} fullWidth size="sm" />
          <Input type="date" label={t("Calculate as of", "या तारखेपर्यंत", "इस तारीख तक")}
            required value={asOf} onChange={(event) => { setAsOf(event.target.value); clear(); }} fullWidth size="sm" />
        </div>
        <Button type="submit" fullWidth>{t("Calculate age", "वय मोजा", "आयु निकालें")}</Button>
      </form>
      <div aria-live="polite">
        {error && <p role="alert">{error}</p>}
        {result && (
          <div className="utility-age-result">
            {result.map((value, i) => (
              <div key={i}>
                <strong>{value}</strong>
                <span>{[t("Years", "वर्षे", "वर्ष"), t("Months", "महिने", "महीने"), t("Days", "दिवस", "दिन")][i]}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
