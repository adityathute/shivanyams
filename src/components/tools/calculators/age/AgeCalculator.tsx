/* File Location: shivanyams/src/components/tools/calculators/age/AgeCalculator.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 66f38e0090ba0d074ab6777b1f66302d8555b167
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age calculator retains calculation and translations; optional embedded heading and adaptive date row; SDK Input/Button/AnimatedNumber/Alert/AlertCircleIcon (5), app-local ToolIcon (1); six animated age units with live local-clock updates for today and fixed date-only results otherwise. Compact SDK danger alert with localized validation message; timers and errors cleared on edit/unmount; AgeCalculator.css and shared utilities.css. Browser checks pending.
 */
"use client";

import { recordToolSuccess } from "../../../../lib/portal-activity";

import { useEffect, useState, type FormEvent } from "react";
import { Alert, AlertCircleIcon, AnimatedNumber, Button, Input } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { titles } from "../../utilities";
import { calendarAgeWithTime, localDateValue, getAgeUnitLabel } from "./calculateAge";
import { ToolIcon } from "../../icons";
import "../../utilities.css";
import "./AgeCalculator.css";

export function AgeCalculator({ titleId, showTitle = true }: { titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const index = language === "mr" ? 1 : language === "hi" ? 2 : 0;
  const t = (...labels: string[]) => labels[index];
  const [birth, setBirth] = useState("");
  const [asOf, setAsOf] = useState(() => localDateValue(new Date()));
  const [result, setResult] = useState<number[] | null>(null);
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!live) return;

    // Read the actual clock instead of incrementing counters, including after a suspended tab.
    const tick = () => {
      const now = new Date();
      const today = localDateValue(now);
      setAsOf(today);
      setResult(calendarAgeWithTime(birth, today, now));
    };
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [birth, live]);

  function clear() {
    setLive(false);
    setResult(null);
    setError("");
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clear();
    try {
      const now = new Date();
      setResult(calendarAgeWithTime(birth, asOf, now));
      recordToolSuccess("age");
      setLive(asOf === localDateValue(now));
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
      {error && (
        <Alert
          color="danger"
          size="sm"
          className="utility-validation-alert utility-age-error"
          icon={<AlertCircleIcon size={20} color="current" decorative />}
        >
          {error}
        </Alert>
      )}
      {result && (
        <>
          <div className="utility-age-result" role="group" aria-label={t("Calculated age", "गणना केलेले वय", "गणना की गई आयु")}>
            {result.map((value, i) => (
              <div key={i}>
                <AnimatedNumber
                  className="utility-age-value"
                  value={value}
                  duration={220}
                  animateOnMount
                  format={(displayValue) => (
                    <>
                      <strong>{displayValue}</strong>
                      <span>{getAgeUnitLabel(i, displayValue, language)}</span>
                    </>
                  )}
                />
              </div>
            ))}
          </div>
          <p className="utility-age-time-note">
            {live
              ? t("Live • Birth time assumed to be midnight.", "लाइव्ह • जन्मवेळ मध्यरात्र गृहीत धरली आहे.", "लाइव • जन्म का समय मध्यरात्रि माना गया है।")
              : t("Time is calculated at midnight on the selected dates.", "निवडलेल्या तारखांसाठी मध्यरात्रीची वेळ धरली आहे.", "चुनी गई तिथियों के लिए मध्यरात्रि का समय माना गया है।")}
          </p>
        </>
      )}
    </section>
  );
}
