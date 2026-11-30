/*
 * File Location: shivanyams/src/components/portal/post/NewsletterSubscribeButton.tsx
 * Reference Repositories:
 *   shivanya-sdk v1.0.0 (branch sdk-v2)
 *   shivanya-auth v1.0.0 (branch auth-v2)
 *
 * Repository Commit: a3e802f7ba90b45a1d57fd180d9672e768de93fd
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Batch 12 post-detail audit. UI Audit: 2 SDK components: IconButton, CloseIcon, MailIcon. CSS mapping: NewsletterSubscribeButton.css (36 selector blocks; 34 unique; 2 repeated selector names / 2 repeated occurrences). Invalid disabled cursor value corrected; remaining duplicate selectors and legacy modal styling pending.
 */
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { IconButton, CloseIcon, MailIcon } from "shivanya-ui";
import "./../../../styles/legacy/components/portal/post/NewsletterSubscribeButton.css";
import { authenticatedFetch } from "../../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../category/CategoryGrid";

const GUEST_SUBSCRIPTION_KEY = "shivanyams:guest-newsletter";

type Language = "en" | "mr" | "hi";

const labels = {
  en: {
    button: "Subscribe",
    subscribed: "Subscribed",
    unsubscribe: "Unsubscribe",
    subscribedInfo: "You are subscribed to email updates. You can unsubscribe at any time.",
    unsubscribeError: "Unable to unsubscribe right now. Please try again.",
    alreadyUnsubscribed: "This email is already unsubscribed.",
    notSubscribed: "This email is not subscribed to updates.",
    confirmationRequired: "A valid unsubscribe confirmation is required for this email.",
    unsubscribeSuccess: "You have successfully unsubscribed from SHIVANYAMS updates.",
    title: "Stay Connected",
    subscribedTitle: "You’re Connected",
    description: "Stay connected with us for important updates.",
    email: "Email address",
    placeholder: "Enter your email address",
    submit: "Subscribe",
    close: "Close",
    success: "You are subscribed to SHIVANYAMS updates.",
    alreadySubscribed: "This email is already subscribed to updates.",
    error: "Unable to subscribe right now. Please try again.",
    invalid: "Please enter a valid email address.",
  },
  mr: {
    button: "सबस्क्राइब करा",
    subscribed: "सबस्क्राइब केले",
    unsubscribe: "सबस्क्रिप्शन बंद करा",
    subscribedInfo: "तुम्ही ईमेल अपडेट्ससाठी सबस्क्राइब केले आहे. तुम्ही कधीही सबस्क्रिप्शन बंद करू शकता.",
    unsubscribeError: "सध्या सबस्क्रिप्शन बंद करता आले नाही. पुन्हा प्रयत्न करा.",
    alreadyUnsubscribed: "या ईमेलचे सबस्क्रिप्शन आधीच बंद केले आहे.",
    notSubscribed: "हा ईमेल अपडेट्ससाठी सबस्क्राइब केलेला नाही.",
    confirmationRequired: "या ईमेलसाठी वैध अनसबस्क्राइब पुष्टी आवश्यक आहे.",
    unsubscribeSuccess: "तुम्ही SHIVANYAMS अपडेट्समधून यशस्वीरीत्या अनसबस्क्राइब केले आहे.",
    title: "आमच्याशी जोडलेले राहा",
    subscribedTitle: "तुम्ही जोडले गेले आहात",
    description: "महत्त्वाच्या अपडेट्ससाठी आमच्याशी जोडलेले राहा.",
    email: "ईमेल पत्ता",
    placeholder: "तुमचा ईमेल पत्ता टाका",
    submit: "सबस्क्राइब करा",
    close: "बंद करा",
    success: "तुम्ही SHIVANYAMS अपडेट्ससाठी सबस्क्राइब केले आहे.",
    alreadySubscribed: "हा ईमेल आधीपासून अपडेट्ससाठी सबस्क्राइब आहे.",
    error: "सध्या सबस्क्राइब करता आले नाही. पुन्हा प्रयत्न करा.",
    invalid: "कृपया योग्य ईमेल पत्ता टाका.",
  },
  hi: {
    button: "सब्सक्राइब करें",
    subscribed: "सब्सक्राइब किया",
    unsubscribe: "अनसब्सक्राइब करें",
    subscribedInfo: "आप ईमेल अपडेट्स के लिए सब्सक्राइब हैं। आप कभी भी अनसब्सक्राइब कर सकते हैं।",
    unsubscribeError: "अभी अनसब्सक्राइब नहीं हो सका। कृपया फिर से प्रयास करें.",
    alreadyUnsubscribed: "यह ईमेल पहले से ही अनसब्सक्राइब है।",
    notSubscribed: "यह ईमेल अपडेट्स के लिए सब्सक्राइब नहीं है।",
    confirmationRequired: "इस ईमेल के लिए वैध अनसब्सक्राइब पुष्टि आवश्यक है।",
    unsubscribeSuccess: "आपने SHIVANYAMS अपडेट्स से सफलतापूर्वक अनसब्सक्राइब कर लिया है।",
    title: "हमसे जुड़े रहें",
    subscribedTitle: "आप हमसे जुड़ गए हैं",
    description: "महत्वपूर्ण अपडेट्स के लिए हमसे जुड़े रहें।",
    email: "ईमेल पता",
    placeholder: "अपना ईमेल पता दर्ज करें",
    submit: "सब्सक्राइब करें",
    close: "बंद करें",
    success: "आपने SHIVANYAMS अपडेट्स के लिए सब्सक्राइब कर लिया है।",
    alreadySubscribed: "यह ईमेल पहले से ही अपडेट्स के लिए सब्सक्राइब है।",
    error: "अभी सब्सक्राइब नहीं हो सका। कृपया फिर से प्रयास करें।",
    invalid: "कृपया सही ईमेल पता दर्ज करें।",
  },
};

export function NewsletterSubscribeButton({ language = "en", className = "" }: { language?: Language; className?: string }) {
  const { user, loading: authLoading } = useAuth();
  const t = labels[language] || labels.en;
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const accountKey = user ? `account:${user.email ?? ""}` : "guest";
  const [resolvedKey, setResolvedKey] = useState<string | null>(null);
  const [justSubscribed, setJustSubscribed] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const isAccountSubscribed = Boolean(user && subscribed);
  const [unsubscribeToken, setUnsubscribeToken] = useState("");
  const [tokenEmail, setTokenEmail] = useState("");
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const subscribe = useCallback(async (guestEmail?: string) => {
    setBusy(true);
    setMessage("");
    try {
      const response = await authenticatedFetch(getPortalApiUrl("newsletter/subscribe/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          ...(user ? {} : { email: guestEmail?.trim().toLowerCase() || "" }),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(payload.email?.[0] || payload.detail || t.error);
      }
      setSubscribed(Boolean(payload.subscribed));
      if (user && payload.subscribed) setJustSubscribed(!payload.already_subscribed);
      setUnsubscribeToken(payload.unsubscribe_token || "");
      setSuccess(true);
      setMessage(payload.already_subscribed ? t.alreadySubscribed : t.success);
      if (!user && guestEmail && payload.subscribed) {
        setEmail(guestEmail.trim().toLowerCase());
        setJustSubscribed(true);
        setTokenEmail(guestEmail.trim().toLowerCase());
        try { sessionStorage.setItem(GUEST_SUBSCRIPTION_KEY, "subscribed"); sessionStorage.setItem(GUEST_SUBSCRIPTION_KEY + ":confirmation", JSON.stringify({ email: guestEmail.trim().toLowerCase(), unsubscribe_token: payload.unsubscribe_token || "" })); } catch { /* Storage is optional. */ }
      }
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : t.error);
    } finally {
      setBusy(false);
    }
  }, [language, user, t.error, t.success, t.alreadySubscribed]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setResolvedKey(null);
      setJustSubscribed(false);
      if (!user) {
        let remembered = false;
        try { remembered = sessionStorage.getItem(GUEST_SUBSCRIPTION_KEY) === "subscribed"; const saved = JSON.parse(sessionStorage.getItem(GUEST_SUBSCRIPTION_KEY + ":confirmation") || "null"); if (saved?.email && saved?.unsubscribe_token) { setEmail(saved.email); setTokenEmail(saved.email); setUnsubscribeToken(saved.unsubscribe_token); } } catch { /* Storage is optional. */ }
        setSubscribed(remembered);
        setMessage("");
        setSuccess(false);
        setChecking(false);
        setResolvedKey(accountKey);
        return;
      }
  
      setChecking(true);
      authenticatedFetch(getPortalApiUrl("newsletter/subscribe/"), { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return null;
          return response.json();
        })
        .then((payload) => {
          if (!active || !payload) return;
          setSubscribed(Boolean(payload.subscribed));
          setResolvedKey(accountKey);
          if (payload.subscribed) {
            setSuccess(true);
            setMessage(t.success);
          } else {
            setSuccess(false);
            setMessage("");
          }
        })
        .catch(() => undefined)
        .finally(() => {
          if (active) setChecking(false);
        });
  
    });

    return () => {
      active = false;
    };
  }, [accountKey, authLoading, t.success, user]);

  const unsubscribe = useCallback(async () => {
    if (!user && (!validEmail || !unsubscribeToken || tokenEmail !== email.trim().toLowerCase())) {
      setSuccess(false);
      setMessage(!validEmail ? t.invalid : t.confirmationRequired);
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await authenticatedFetch(getPortalApiUrl("newsletter/subscribe/"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user ? {} : { email: email.trim().toLowerCase(), unsubscribe_token: unsubscribeToken }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.detail || t.unsubscribeError);
      setSubscribed(false);
      setJustSubscribed(false);
      setSuccess(false);
      if (!user) {
        try { sessionStorage.removeItem(GUEST_SUBSCRIPTION_KEY); } catch { /* Storage is optional. */ }
        setSuccess(true);
        setMessage(payload.already_unsubscribed ? t.alreadyUnsubscribed : payload.not_subscribed ? t.notSubscribed : t.unsubscribeSuccess);
      }
    } catch (error) {
      setSuccess(false);
      setMessage(error instanceof Error ? error.message : t.unsubscribeError);
    } finally {
      setBusy(false);
    }
  }, [email, unsubscribeToken, tokenEmail, validEmail, user, t.invalid, t.confirmationRequired, t.unsubscribeError, t.unsubscribeSuccess, t.alreadyUnsubscribed, t.notSubscribed]);

  function handleSubscribeClick() {
    setMessage("");
    if (user && subscribed) {
      void unsubscribe();
      return;
    }
    if (user) {
      void subscribe();
      return;
    }
    setSuccess(false);
    setOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage(t.invalid);
      setSuccess(false);
      return;
    }
    await subscribe(normalizedEmail);
  }

  if (authLoading || checking) return null;
  if (resolvedKey !== accountKey) return null;
  if (isAccountSubscribed && !justSubscribed) return null;
  return (<>
  {subscribed && justSubscribed ? (
    <section className={`subscribe-panel newsletter-account-success ${className}`}>
      <span className="newsletter-account-success-icon" aria-hidden="true">✓</span>
      <div className="subscribe-content newsletter-subscribe-content" role="status">
        <h3>{t.subscribedTitle}</h3>
        <p>{language === "en" ? "Subscribed to SHIVANYAMS updates." : t.success} {" · "}<Link href="/unsubscribe" className="newsletter-account-success-link">{t.unsubscribe}</Link></p>
        {message && !success && !open ? <p>{message}</p> : null}
      </div>
    </section>
  ) : null}
  {!isAccountSubscribed ? (
    <section className={`subscribe-panel ${className}`}>
      <div className="subscribe-icon"><MailIcon /></div>
      <div className="subscribe-content newsletter-subscribe-content">
        <h3>{isAccountSubscribed ? t.subscribedTitle : t.title}</h3>
        <p>{t.description}</p>
      </div>
      <button
        type="button"
        className={`subscribe-button${isAccountSubscribed ? " is-subscribed" : ""}`}
        onClick={handleSubscribeClick}
        disabled={authLoading || busy || checking}
        aria-label={isAccountSubscribed ? t.unsubscribe : t.button}
        aria-pressed={isAccountSubscribed}
      >
        {isAccountSubscribed ? t.unsubscribe : t.button}
      </button>
      {user && message && !open && !subscribed && !success ? (
        <p className={success ? "newsletter-subscribe-inline success" : "newsletter-subscribe-inline"} role="status">
          {message}
        </p>
      ) : null}
    </section>) : null}
      {open && typeof document !== "undefined" ? createPortal(
        <div className="newsletter-subscribe-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy) setOpen(false);
        }}>
          <section className="newsletter-subscribe-dialog" role="dialog" aria-modal="true" aria-labelledby="newsletter-subscribe-title">
            <IconButton
              size="md"
              variant="ghost"
              iconRotateOnHover
              className="newsletter-subscribe-close"
              onClick={() => { setOpen(false); setMessage(""); }}
              aria-label={t.close}
              title={t.close}
            >
              <CloseIcon />
            </IconButton>
            <span className="newsletter-subscribe-eyebrow">SHIVANYAMS</span>
            <h2 id="newsletter-subscribe-title">{t.title}</h2>
            <p>{t.description}</p>
            <form onSubmit={(event) => void submit(event)}>
              <label htmlFor="newsletter-subscribe-email">{t.email}</label>
              <input
                id="newsletter-subscribe-email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                placeholder={t.placeholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy}
              />
              {message ? <div className={success ? "newsletter-subscribe-message success" : "newsletter-subscribe-message"} role="status">{message}</div> : null}
              <div className="newsletter-subscribe-actions">
                <button type="submit" className="newsletter-subscribe-submit" disabled={busy || !validEmail}>
                  {t.submit}
                </button>
                <button type="button" className="newsletter-subscribe-unsubscribe" onClick={() => void unsubscribe()} disabled={busy || !validEmail}>
                  {t.unsubscribe}
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body
      ) : null}
    </>
  );
}
