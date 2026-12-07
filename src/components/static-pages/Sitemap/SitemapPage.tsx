"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Typography, HomeIcon, ClockIcon, TagIcon, BookmarkIcon, InfoCircleIcon, MailIcon, ShieldCheckIcon, FileTextIcon, AlertCircleIcon, ArrowRightIcon } from "shivanya-ui";
import { getBaseText } from "../../../i18n/dictionaries/base";
import { usePortalLanguage } from "../../portal/context/PortalLanguageContext";
import { PortalFooter } from "../../portal/layout/footer/PortalFooter";
import { STATIC_PORTAL_CATEGORIES, categoryConfig, getCategoryTitle } from "../../portal/category/CategoryGrid";
import { isPortalCategoryEnabled } from "../../../features/category-access";
import "../../../styles/legacy/components/static-pages/Contact/ContactPage.css";
import "../../../styles/legacy/components/static-pages/Sitemap/SitemapPage.css";

const copy = {
  en: { title: "Sitemap", description: "Explore all sections of SHIVANYAMS in one place.", main: "Main pages", categories: "Explore categories", support: "Company & support", legal: "Legal & policies", home: "Home", updates: "Latest Updates", tags: "All Tags", saved: "Saved Posts", about: "About Us", contact: "Contact Us", feedback: "Feedback", privacy: "Privacy Policy", terms: "Terms of Use", disclaimer: "Disclaimer", xml: "XML Sitemap", xmlDescription: "Machine-readable sitemap for search engines.", viewXml: "View XML", totalLinks: "Total links", loadingCount: "Loading…", countUnavailable: "Unavailable" },
  mr: { title: "संकेतस्थळ नकाशा", description: "SHIVANYAMS चे सर्व विभाग एकाच ठिकाणी शोधा.", main: "मुख्य पृष्ठे", categories: "विभाग शोधा", support: "आमच्याबद्दल व मदत", legal: "कायदेशीर माहिती व धोरणे", home: "मुख्यपृष्ठ", updates: "नवीन अपडेट्स", tags: "सर्व टॅग", saved: "जतन केलेल्या पोस्ट", about: "आमच्याबद्दल", contact: "संपर्क", feedback: "अभिप्राय", privacy: "गोपनीयता धोरण", terms: "वापराच्या अटी", disclaimer: "अस्वीकरण", xml: "XML साइटमॅप", xmlDescription: "शोध इंजिनांसाठी मशीन-वाचनीय संकेतस्थळ नकाशा.", viewXml: "XML पहा", totalLinks: "एकूण लिंक", loadingCount: "लोड होत आहे…", countUnavailable: "उपलब्ध नाही" },
  hi: { title: "साइटमैप", description: "SHIVANYAMS के सभी अनुभाग एक ही जगह खोजें।", main: "मुख्य पृष्ठ", categories: "श्रेणियाँ देखें", support: "हमारे बारे में और सहायता", legal: "कानूनी जानकारी और नीतियाँ", home: "मुखपृष्ठ", updates: "नवीनतम अपडेट", tags: "सभी टैग", saved: "सेव की गई पोस्ट", about: "हमारे बारे में", contact: "संपर्क करें", feedback: "प्रतिक्रिया", privacy: "गोपनीयता नीति", terms: "उपयोग की शर्तें", disclaimer: "अस्वीकरण", xml: "XML साइटमैप", xmlDescription: "सर्च इंजन के लिए मशीन-पठनीय साइटमैप।", viewXml: "XML देखें", totalLinks: "कुल लिंक", loadingCount: "लोड हो रहा है…", countUnavailable: "उपलब्ध नहीं" },
};

type SitemapItem = { href: string; label: string; icon: ReactNode; color?: string };

function SitemapLink({ item }: { item: SitemapItem }) {
  return <Link href={item.href} className={`sitemap-link${item.color ? " sitemap-" + item.color : ""}`}>
    <span className="sitemap-icon" aria-hidden="true">{item.icon}</span>
    <span className="sitemap-label">{item.label}</span>
    <span className="sitemap-arrow" aria-hidden="true"><ArrowRightIcon size={15} /></span>
  </Link>;
}

export function SitemapPage() {
  const { language } = usePortalLanguage();
  const t = copy[language as keyof typeof copy] ?? copy.en;
  const [urlCount, setUrlCount] = useState<number | null>(null);
  const [countFailed, setCountFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCount() {
      try {
        const response = await fetch("/sitemap.xml", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error("Sitemap request failed");
        const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
        const namespace = "http://www.sitemaps.org/schemas/sitemap/0.9";
        if (xml.querySelector("parsererror") || xml.documentElement.localName !== "urlset" || xml.documentElement.namespaceURI !== namespace) {
          throw new Error("Invalid sitemap XML");
        }
        const count = Array.from(xml.documentElement.children).filter(node =>
          node.localName === "url" && node.namespaceURI === namespace &&
          Array.from(node.children).some(child => child.localName === "loc" && child.namespaceURI === namespace && child.textContent?.trim())
        ).length;
        if (!controller.signal.aborted) setUrlCount(count);
      } catch {
        if (!controller.signal.aborted) setCountFailed(true);
      }
    }
    void loadCount();
    return () => controller.abort();
  }, []);

  const groups: { title: string; items: SitemapItem[] }[] = [
    { title: t.main, items: [
      { href: "/", label: t.home, icon: <HomeIcon /> },
      { href: "/updates", label: t.updates, icon: <ClockIcon /> },
      { href: "/useful-links", label: getBaseText("usefulLinks", language), icon: <ArrowRightIcon /> },
      { href: "/tags", label: t.tags, icon: <TagIcon /> },
      { href: "/saved", label: t.saved, icon: <BookmarkIcon /> },
    ] },
    { title: t.categories, items: STATIC_PORTAL_CATEGORIES.filter(c => isPortalCategoryEnabled(c.slug)).map(c => ({
      href: categoryConfig[c.slug].href, label: getCategoryTitle(c, language), icon: categoryConfig[c.slug].icon, color: categoryConfig[c.slug].color,
    })) },
    { title: t.support, items: [
      { href: "/about", label: t.about, icon: <InfoCircleIcon /> },
      { href: "/contact", label: t.contact, icon: <MailIcon /> },
      { href: "/feedback", label: t.feedback, icon: <MailIcon /> },
    ] },
    { title: t.legal, items: [
      { href: "/privacy", label: t.privacy, icon: <ShieldCheckIcon /> },
      { href: "/terms", label: t.terms, icon: <FileTextIcon /> },
      { href: "/disclaimer", label: t.disclaimer, icon: <AlertCircleIcon /> },
    ] },
  ];
  return <>
    <main className="contact-page sitemap-page">
      <div className="contact-page-header">
        <div>
          <Typography as="h1" variant="h1" className="contact-page-title">{t.title}</Typography>
          <Typography className="contact-page-description">{t.description}</Typography>
        </div>
      </div>
      <nav className="sitemap-sections" aria-label={t.title}>
        {groups.filter(group => group.items.length > 0).map(group => <section key={group.title} className="sitemap-section">
          <h2>{group.title}</h2>
          <div className="sitemap-grid">{group.items.map(item => <SitemapLink key={item.href} item={item} />)}</div>
        </section>)}
        <section className="sitemap-section sitemap-xml">
          <div className="sitemap-xml-heading">
            <h2>{t.xml}</h2>
            <span className="sitemap-url-count" role="status" title={urlCount !== null ? `${t.totalLinks}: ${urlCount.toLocaleString("en-IN")}` : undefined}>
              {t.totalLinks}: {urlCount !== null ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(urlCount).toLowerCase() : countFailed ? t.countUnavailable : t.loadingCount}
            </span>
          </div>
          <p>{t.xmlDescription}</p>
          <a className="sitemap-link" href="/sitemap.xml">
            <span className="sitemap-icon" aria-hidden="true"><FileTextIcon /></span>
            <span className="sitemap-label">{t.viewXml}</span>
            <span className="sitemap-arrow" aria-hidden="true"><ArrowRightIcon size={15} /></span>
          </a>
        </section>
      </nav>
    </main>
    <PortalFooter />
  </>;
}
