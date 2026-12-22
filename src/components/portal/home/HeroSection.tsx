"use client";

import "../../../styles/legacy/components/portal/home/HeroSection.css";
import { memo } from "react";
import { usePortalLanguage } from "../context/PortalLanguageContext";
import { baseDictionary, getBaseText } from "../../../i18n/dictionaries/base";

/** Responsive homepage introduction with static, decorative SVG artwork. */
export const HeroSection = memo(function HeroSection() {
  const { language } = usePortalLanguage();
  const t = (key: keyof typeof baseDictionary) => getBaseText(key, language);

  return (
    <section className="home-intro" aria-labelledby="home-intro-title">
      <div className="home-intro-copy">
        <span className="home-intro-eyebrow">{t("heroEyebrow")}</span>
        <h1 id="home-intro-title">{t("heroTitleLine1")}{" "}{t("heroTitleLine2")}</h1>
        <p>{t("heroDescription")}</p>
      </div>
      <svg className="home-intro-art" viewBox="0 0 200 180" width="200" height="180" aria-hidden="true" focusable="false">
        <circle cx="104" cy="89" r="75" fill="#dceaff" className="home-intro-art-halo" />
        <rect x="40" y="43" width="102" height="116" rx="8" fill="#a5c8ff" transform="rotate(-12 91 101)" />
        <rect x="53" y="25" width="99" height="126" rx="8" fill="#fff" stroke="#a7c8f6" />
        <rect x="68" y="43" width="68" height="10" rx="3" fill="#2563eb" />
        <path d="M70 67h47 M70 86h47 M70 105h47 M70 124h35" fill="none" stroke="#b9cde8" strokeWidth="5" strokeLinecap="round" />
        <path d="M133 60a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M133 79a7 7 0 1 0 0 14 7 7 0 1 0 0-14 M133 98a7 7 0 1 0 0 14 7 7 0 1 0 0-14" fill="#d1fae5" />
        <path d="m130 67 2 2 4-4 m-6 21 2 2 4-4 m-6 21 2 2 4-4" fill="none" stroke="#15803d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="139" y="103" width="23" height="14" rx="4" fill="none" stroke="#2563eb" strokeWidth="5" />
        <rect x="116" y="112" width="69" height="46" rx="7" fill="#2563eb" />
        <path d="M116 129Q150 144 185 129" stroke="#93c5fd" strokeWidth="2" fill="none" />
        <rect x="145" y="131" width="11" height="8" rx="2" fill="#fff" />
        <circle cx="27" cy="40" r="5" fill="#93c5fd" />
        <circle cx="175" cy="64" r="6" fill="#93c5fd" />
      </svg>
    </section>
  );
});
