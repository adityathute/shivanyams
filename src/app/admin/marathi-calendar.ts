// File Location: shivanyams/src/app/admin/marathi-calendar.ts
// References: existing astronomy-engine; SDK/Auth read-only.
// Cleanup Status: Not Reviewed; display-only digit formatting.
// Display-only approximate amanta calendar at Maharashtra reference sunrise.
// Existing astronomy-engine dependency; no API or per-second calculation.
import { Body, Observer, MoonPhase, SearchMoonPhase, SearchRiseSet, SunPosition } from "astronomy-engine";
const months = ["चैत्र", "वैशाख", "ज्येष्ठ", "आषाढ", "श्रावण", "भाद्रपद", "आश्विन", "कार्तिक", "मार्गशीर्ष", "पौष", "माघ", "फाल्गुन"];
const years = ["प्रभव", "विभव", "शुक्ल", "प्रमोद", "प्रजापती", "आंगिरस", "श्रीमुख", "भाव", "युवा", "धाता", "ईश्वर", "बहुधान्य", "प्रमाथी", "विक्रम", "वृष", "चित्रभानू", "स्वभानू", "तारण", "पार्थिव", "व्यय", "सर्वजित", "सर्वधारी", "विरोधी", "विकृती", "खर", "नंदन", "विजय", "जय", "मन्मथ", "दुर्मुख", "हेमलंबी", "विलंबी", "विकारी", "शार्वरी", "प्लव", "शुभकृत", "शोभकृत", "क्रोधी", "विश्वावसु", "पराभव", "प्लवंग", "कीलक", "सौम्य", "साधारण", "विरोधकृत", "परिधावी", "प्रमादी", "आनंद", "राक्षस", "नल", "पिंगल", "कालयुक्त", "सिद्धार्थी", "रौद्र", "दुर्मती", "दुंदुभी", "रुधिरोद्गारी", "रक्ताक्षी", "क्रोधन", "अक्षय"];
// The Panchang alone uses Devanagari digits, independent of browser locale.
const marathiDigits = (value: number) => String(value).replace(/[0-9]/g, digit => "०१२३४५६७८९"[Number(digit)]);
const mod = (value: number, n: number) => ((value % n) + n) % n;
export function marathiDate(day: string): string | null {
  const midnight = new Date(`${day}T00:00:00+05:30`);
  if (!Number.isFinite(midnight.getTime())) return null;
  const sunrise = SearchRiseSet(Body.Sun, new Observer(19.7515, 75.7139, 0), 1, midnight, 1);
  if (!sunrise) return null;
  const previous = SearchMoonPhase(0, sunrise.date, -32);
  const next = SearchMoonPhase(0, sunrise.date, 32);
  if (!previous || !next) return null;
  function sign(date: Date) {
    // Approximate mean Lahiri offset; do not assert month near sign boundaries.
    const year = 2000 + (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.2425 * 86400000);
    const longitude = mod(SunPosition(date).elon - (23.8531 + (year - 2000) * 0.01397), 360);
    if (Math.min(longitude % 30, 30 - longitude % 30) < 0.08) return null;
    return Math.floor(longitude / 30);
  }
  const before = sign(previous.date), after = sign(next.date);
  if (before === null || after === null || mod(after - before, 12) > 1) return null;
  const index = mod(before + 1, 12);
  const phase = Math.floor(mod(MoonPhase(sunrise.date), 360) / 12);
  const tithi = phase % 15 + 1;
  const paksha = phase < 15 ? "शुद्ध" : "वद्य";
  const year = Number(day.slice(0, 4));
  const month = Number(day.slice(5, 7));
  const yearStart = month <= 4 && index >= 9 ? year - 1 : year;
  const shaka = yearStart - 78;
  return `${before === after ? "अधिक " : ""}${months[index]} ${paksha} ${marathiDigits(tithi)}, शके ${marathiDigits(shaka)} · ${years[mod(yearStart - 1987, 60)]} संवत्सर`;
}
