/*
 * File Location: shivanyams/src/components/portal/layout/footer/PortalFooter.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 */
"use client";

import { FOOTER_USEFUL_LINKS_DISPLAY_LIMIT } from "../../utils/important-links-config";
import { withOutboundUtm } from "../../utils/outbound-utm";

import Image from "next/image";
import Link from "next/link";
import { Button } from "shivanya-ui";
import { useRouter } from "next/navigation";

import {
  STATIC_PORTAL_CATEGORIES,
  categoryConfig,
  getCategoryTitle,
  type Language,
} from "../../category/CategoryGrid";
import { getBaseText } from "../../../../i18n/dictionaries/base";
import { isPortalCategoryEnabled } from "../../../../features/category-access";

import { usePortalLanguage } from "../../context/PortalLanguageContext";
import { useImportantLinks } from "../../utils/useImportantLinks";

import {
  FacebookIcon,
  InstagramIcon,
  TwitterIcon,
  YoutubeIcon,
  WhatsappIcon,
  TelegramIcon,
  MapPinIcon,
  MailIcon,
  ThreadsIcon,
  LinkIcon,
  ArrowRightIcon,
} from "shivanya-ui";

export function PortalFooter() {
  const { language } = usePortalLanguage();
  const { links, getLinkTitle } = useImportantLinks();
  const router = useRouter();

  const sortedCategories = STATIC_PORTAL_CATEGORIES.filter((category) =>
    isPortalCategoryEnabled(category.slug),
  );

  return (
    <div className="portal-footer-area">
      <footer className="portal-footer" id="contact">
        <div className="footer-main">
          <div className="footer-brand">
            <Link prefetch={false} className="brand" href="/">
              <Image
                src="/images/logo/logo-128.webp"
                alt="SHIVANYAMS Logo"
                width={36}
                height={36}
                className="brand-logo-img footer-brand-logo"
                priority
              />

              <span className="footer-brand-text">
                <strong aria-label="SHIVANYAMS">
                  <span className="footer-brand-shivanya">Shivanya</span>
                  <span className="footer-brand-ms">MS</span>
                </strong>
                <small>Your Digital Partner</small>
              </span>
            </Link>
            <p className="footer-brand-desc">
              {getBaseText("footerDescription", language)}
            </p>

            <div className="social-links">
              <a
                href={withOutboundUtm(
                  "https://www.youtube.com/@Shivanya-MS",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
              >
                <YoutubeIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://www.facebook.com/profile.php?id=61596321414691",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <FacebookIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://whatsapp.com/channel/0029VbCnsGAJpe8iDaN4qM3g",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
              >
                <WhatsappIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://www.instagram.com/shivanyams",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <InstagramIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://www.threads.net/@shivanyams",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Threads"
              >
                <ThreadsIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://x.com/shivanyams",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X / Twitter"
              >
                <TwitterIcon size={20} />
              </a>

              <a
                href={withOutboundUtm(
                  "https://t.me/+Qk03yff1TUBkNzg1",
                  "footer_social",
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
              >
                <TelegramIcon size={20} />
              </a>
            </div>
          </div>

          <div className="footer-category-col">
            <h3>{getBaseText("importantSections", language)}</h3>

            {sortedCategories.map((category) => {
              const config = categoryConfig[category.slug];

              return (
                <Link prefetch={false}
                  key={category.slug}
                  href={config.href}
                  className="footer-category-link"
                >
                  <span className="footer-category-icon" aria-hidden="true">
                    {config.icon}
                  </span>
                  <span>
                    {getCategoryTitle(category, language as Language)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="footer-useful-links-col">
            <h3>{getBaseText("usefulLinks", language)}</h3>

            {links.slice(0, FOOTER_USEFUL_LINKS_DISPLAY_LIMIT).map((link) => (
              <a
                key={link.id}
                href={withOutboundUtm(link.url, "footer")}
                data-useful-link-id={link.id}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-useful-link"
              >
                <LinkIcon size={16} />
                <span>{getLinkTitle(link, language)}</span>
              </a>
            ))}
            {links.length > 0 && (
              <Link prefetch={false} href="/useful-links" className="footer-useful-link">
                <ArrowRightIcon size={16} />
                <span>
                  {language === "mr"
                    ? "सर्व लिंक्स पहा"
                    : language === "hi"
                      ? "सभी लिंक देखें"
                      : "View All Links"}
                </span>
              </Link>
            )}
          </div>

          <div className="contact-col">
            <h3>{getBaseText("contactUs", language)}</h3>

            <p className="footer-contact-item">
              <MailIcon size={16} />
              <span>{getBaseText("contactEmail", language)}</span>
            </p>

            <p className="footer-contact-item">
              <MapPinIcon size={16} />
              <span>{getBaseText("contactLocation", language)}</span>
            </p>

            <Button
              variant="primary"
              size="md"
              className="contact-button"
              startIcon={<MailIcon size={16} color="currentColor" />}
              onClick={() => router.push("/contact")}
            >
              {getBaseText("contactButton", language)}
            </Button>
          </div>
        </div>
      </footer>

      <div className="footer-bottom">
        <div>
          <a href="/about">About Us</a>
          <a href="/privacy">Privacy</a>
          <a href="/privacy#analytics-settings">
            {language === "mr"
              ? "कुकी"
              : language === "hi"
                ? "कुकी"
                : "Cookie"}
          </a>
          <a href="/terms">Terms</a>
          <a href="/feedback">Feedback</a>
          <a href="/disclaimer">Disclaimer</a>
          <a href="/sitemap">
            {language === "mr"
              ? "संकेतस्थळ नकाशा"
              : language === "hi"
                ? "साइटमैप"
                : "Sitemap"}
          </a>
          <a href="/contact">Contact Us</a>
        </div>
        <span>
          © {new Date().getFullYear()} SHIVANYAMS. All rights reserved.
        </span>
      </div>
    </div>
  );
}
