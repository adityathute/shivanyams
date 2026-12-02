/* File Location: shivanyams/src/components/tools/UtilityWorkspace.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 55d564bb0ef5a33912fe19f2270ac114767c93ce
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age calculator only, reused in tool posts and Quick Use. SDK (2): Input, Button; app-local (1): ToolIcon; CSS: utilities.css; no native duplicate form controls; runtime verification pending.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "shivanya-ui";
import { usePortalLanguage } from "../portal/context/PortalLanguageContext";
import { calendarAge, titles, type Utility } from "./utilities";
import { ToolIcon } from "./icons";
import "./utilities.css";

export function UtilityWorkspace({ tool, titleId }: { tool: Utility; titleId?: string }) {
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
      <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey={tool} />{titles[tool][index]}</h2>
      <form onSubmit={calculate}>
        <Input type="date" label={t("Date of birth", "जन्मतारीख", "जन्मतिथि")}
          required value={birth} onChange={(event) => { setBirth(event.target.value); clear(); }} fullWidth size="sm" />
        <Input type="date" label={t("Calculate as of", "या तारखेपर्यंत", "इस तारीख तक")}
          required value={asOf} onChange={(event) => { setAsOf(event.target.value); clear(); }} fullWidth size="sm" />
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
