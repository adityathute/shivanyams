"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import "../../styles/legacy/components/portal/post/NewsletterSubscribeButton.css";
import { useAuth } from "shivanya-auth";
import { usePortalLanguage } from "../../components/portal/context/PortalLanguageContext";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../../components/portal/category/CategoryGrid";

const copy = {
  en: { title: "Unsubscribe", prompt: "Do you want to stop receiving SHIVANYAMS email updates?", confirm: "Confirm unsubscribe", done: "Successfully unsubscribed.", already: "This email is already unsubscribed.", missing: "This email is not subscribed to updates.", home: "Back to homepage", login: "Please sign in to manage your subscription.", error: "Unable to unsubscribe. Please try again.", loading: "Loading…" },
  mr: { title: "सबस्क्रिप्शन बंद करा", prompt: "तुम्हाला SHIVANYAMS ईमेल अपडेट्स मिळणे बंद करायचे आहे का?", confirm: "सबस्क्रिप्शन बंद करा", done: "सबस्क्रिप्शन यशस्वीरीत्या बंद केले.", already: "या ईमेलचे सबस्क्रिप्शन आधीच बंद केले आहे.", missing: "हा ईमेल अपडेट्ससाठी सबस्क्राइब केलेला नाही.", home: "मुख्यपृष्ठावर परत जा", login: "सबस्क्रिप्शन व्यवस्थापित करण्यासाठी लॉग इन करा.", error: "सबस्क्रिप्शन बंद करता आले नाही. पुन्हा प्रयत्न करा.", loading: "लोड होत आहे…" },
  hi: { title: "अनसब्सक्राइब करें", prompt: "क्या आप SHIVANYAMS ईमेल अपडेट प्राप्त करना बंद करना चाहते हैं?", confirm: "अनसब्सक्राइब करें", done: "सफलतापूर्वक अनसब्सक्राइब किया गया।", already: "यह ईमेल पहले से ही अनसब्सक्राइब है।", missing: "यह ईमेल अपडेट्स के लिए सब्सक्राइब नहीं है।", home: "मुखपृष्ठ पर वापस जाएँ", login: "सब्सक्रिप्शन प्रबंधित करने के लिए लॉग इन करें।", error: "अनसब्सक्राइब नहीं हो सका। फिर से प्रयास करें।", loading: "लोड हो रहा है…" },
};

export default function UnsubscribePage() {
  const { user, loading } = useAuth();
  const { language } = usePortalLanguage();
  const t = copy[language as keyof typeof copy] || copy.en;
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<"done" | "already" | "missing" | null>(null);
  const [error, setError] = useState(false);
  const [email, setEmail] = useState("");
  const [edited, setEdited] = useState(false);
  const fields = language === "mr" ? { email: "ईमेल पत्ता", placeholder: "तुमचा ईमेल पत्ता टाका", unauthorized: "या ईमेलसाठी वैध अनसबस्क्राइब पुष्टी आवश्यक आहे." } : language === "hi" ? { email: "ईमेल पता", placeholder: "अपना ईमेल पता दर्ज करें", unauthorized: "इस ईमेल के लिए वैध अनसब्सक्राइब पुष्टि आवश्यक है।" } : { email: "Email address", placeholder: "Enter your email address", unauthorized: "A valid unsubscribe confirmation is required for this email address." };
  const normalizedEmail = email.trim().toLowerCase();
  const accountEmail = user?.email?.trim().toLowerCase() || "";
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
  const [authorizationError, setAuthorizationError] = useState(false);

  const [guest, setGuest] = useState<{ email: string; unsubscribe_token: string } | null>(null);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const value = JSON.parse(sessionStorage.getItem("shivanyams:guest-newsletter:confirmation") || "null");
        if (typeof value?.email === "string" && typeof value?.unsubscribe_token === "string" && value.unsubscribe_token) setGuest(value);
      } catch { /* No usable guest confirmation. */ }
    });
    return () => { active = false; };
  }, []);

  const [previousEmailInputs, setPreviousEmailInputs] = useState(() => [true, undefined, undefined, false] as const as readonly [boolean, string | null | undefined, string | null | undefined, boolean]);
  if (previousEmailInputs[0] !== loading || previousEmailInputs[1] !== user?.email || previousEmailInputs[2] !== guest?.email || previousEmailInputs[3] !== edited) {
    setPreviousEmailInputs([loading, user?.email, guest?.email, edited]);
    if (!loading && !edited) setEmail(user?.email || guest?.email || "");
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || busy || !validEmail) return;
    setAuthorizationError(false);
    setDone(null);
    setError(false);
    if (user ? normalizedEmail !== accountEmail : guest?.email !== normalizedEmail || !guest?.unsubscribe_token) {
      setAuthorizationError(true);
      return;
    }
    setBusy(true);
    setError(false);
    try {
      const response = await authenticatedFetch(getPortalApiUrl("newsletter/subscribe/"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user ? {} : guest),
      });
      if (!response.ok) throw new Error("Unsubscribe failed");
      const payload = await response.json();
      if (!user) {
        try { sessionStorage.removeItem("shivanyams:guest-newsletter"); } catch { /* Storage is optional. */ }
      }
      setDone(payload.already_unsubscribed ? "already" : payload.not_subscribed ? "missing" : "done");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ padding: "24px 16px", width: "100%", boxSizing: "border-box", display: "grid", justifyItems: "center" }}>
      <section className="newsletter-subscribe-dialog" style={{ margin: "24px 0", boxSizing: "border-box" }}>
        <span className="newsletter-subscribe-eyebrow">SHIVANYAMS</span>
        <h2>{t.title}</h2>
        <p>{t.prompt}</p>
        <form onSubmit={(event) => void confirm(event)}>
          <label htmlFor="unsubscribe-email">{fields.email}</label>
          <input id="unsubscribe-email" type="email" autoComplete="email" required maxLength={254} placeholder={fields.placeholder} value={email} disabled={loading || busy} onChange={(event) => { setEdited(true); setEmail(event.target.value); setDone(null); setError(false); setAuthorizationError(false); }} />
          {done ? <div className="newsletter-subscribe-message success" role="status">{t[done]}</div> : null}
          {error || authorizationError ? <div className="newsletter-subscribe-message" role="alert">{authorizationError ? fields.unauthorized : t.error}</div> : null}
          <button className="newsletter-subscribe-unsubscribe" type="submit" disabled={loading || busy || !validEmail}>{loading || busy ? t.loading : t.confirm}</button>
          <Link href="/" style={{ textAlign: "center", fontSize: 12, marginTop: 8 }}>{t.home}</Link>
        </form>
      </section>
    </main>
  );
}
