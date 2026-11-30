"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "shivanya-auth";
import { usePortalLanguage } from "../../components/portal/context/PortalLanguageContext";
import { authenticatedFetch } from "../../lib/authenticated-fetch";
import { getPortalApiUrl } from "../../components/portal/category/CategoryGrid";

const copy = {
  en: { title: "Unsubscribe", prompt: "Do you want to stop receiving ShivanyaMS email updates?", confirm: "Confirm unsubscribe", done: "Successfully unsubscribed.", home: "Back to homepage", login: "Please sign in to manage your subscription.", error: "Unable to unsubscribe. Please try again.", loading: "Loading…" },
  mr: { title: "सबस्क्रिप्शन बंद करा", prompt: "तुम्हाला ShivanyaMS ईमेल अपडेट्स मिळणे बंद करायचे आहे का?", confirm: "सबस्क्रिप्शन बंद करा", done: "सबस्क्रिप्शन यशस्वीरीत्या बंद केले.", home: "मुख्यपृष्ठावर परत जा", login: "सबस्क्रिप्शन व्यवस्थापित करण्यासाठी लॉग इन करा.", error: "सबस्क्रिप्शन बंद करता आले नाही. पुन्हा प्रयत्न करा.", loading: "लोड होत आहे…" },
  hi: { title: "अनसब्सक्राइब करें", prompt: "क्या आप ShivanyaMS ईमेल अपडेट प्राप्त करना बंद करना चाहते हैं?", confirm: "अनसब्सक्राइब करें", done: "सफलतापूर्वक अनसब्सक्राइब किया गया।", home: "मुखपृष्ठ पर वापस जाएँ", login: "सब्सक्रिप्शन प्रबंधित करने के लिए लॉग इन करें।", error: "अनसब्सक्राइब नहीं हो सका। फिर से प्रयास करें।", loading: "लोड हो रहा है…" },
};

export default function UnsubscribePage() {
  const { user, loading } = useAuth();
  const { language } = usePortalLanguage();
  const t = copy[language as keyof typeof copy] || copy.en;
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);

  const [guest, setGuest] = useState<{ email: string; unsubscribe_token: string } | null>(null);
  useEffect(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem("shivanyams:guest-newsletter:confirmation") || "null");
      if (typeof value?.email === "string" && typeof value?.unsubscribe_token === "string" && value.unsubscribe_token) setGuest(value);
    } catch { /* No usable guest confirmation. */ }
  }, []);

  async function confirm() {
    if ((!user && !guest) || busy || done) return;
    setBusy(true);
    setError(false);
    try {
      const response = await authenticatedFetch(getPortalApiUrl("newsletter/subscribe/"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user ? {} : guest),
      });
      if (!response.ok) throw new Error("Unsubscribe failed");
      if (!user) {
        try { sessionStorage.removeItem("shivanyams:guest-newsletter"); sessionStorage.removeItem("shivanyams:guest-newsletter:confirmation"); } catch { /* Storage is optional. */ }
      }
      setDone(true);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ padding: "24px 16px", width: "100%", boxSizing: "border-box" }}>
      <section className="subscribe-panel" style={{ maxWidth: 480, margin: "32px auto", padding: 24 }}>
        <h1>{t.title}</h1>
        <p role="status">{loading ? t.loading : done ? t.done : (user || guest) ? t.prompt : t.login}</p>
        {!loading && (user || guest) && !done ? <button className="subscribe-button" type="button" disabled={busy} onClick={() => void confirm()}>{busy ? t.loading : t.confirm}</button> : null}
        {error ? <p role="alert">{t.error}</p> : null}
        <Link href="/">{t.home}</Link>
      </section>
    </main>
  );
}
