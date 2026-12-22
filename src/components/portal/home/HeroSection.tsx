"use client";

import "../../../styles/legacy/components/portal/home/HeroSection.css";
import { memo } from "react";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../../i18n/dictionaries/base";

/** Compact, text-only homepage introduction. No artwork or animation runtime. */
export const HeroSection = memo(function HeroSection() {
  const { language } = usePortalLanguage();
  const t = (key: keyof typeof baseDictionary) => getBaseText(key, language);

  return (
    <section className="home-intro" aria-labelledby="home-intro-title">
      <span className="home-intro-eyebrow">{t("heroEyebrow")}</span>
      <h1 id="home-intro-title">{t("heroTitleLine1")}{" "}{t("heroTitleLine2")}</h1>
      <p>{t("heroDescription")}</p>
    </section>
  );
});
