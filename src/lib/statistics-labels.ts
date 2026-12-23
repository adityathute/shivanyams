/** Presentation only: never use these labels as API filter keys. */
const languages: Record<string,string> = {en:"English",mr:"मराठी",hi:"हिंदी",english:"English",marathi:"मराठी",hindi:"हिंदी"};
const displayNames = new Intl.DisplayNames(["en"], {type:"region",fallback:"none"});
export function statisticsLabel(value: string | null | undefined, kind: string): string {
  const raw = value?.trim() || "";
  if (!raw || raw.toLowerCase()==="unknown") return "Unknown";
  if(kind==="language") return languages[raw.toLowerCase()] ?? raw;
  if(kind==="country") {
    if(/^[A-Za-z]{2}$/.test(raw)) return displayNames.of(raw.toUpperCase()) ?? raw.toUpperCase();
    return raw;
  }
  if(["device","category","visitor_type","view_type","status"].includes(kind))
    return raw.replaceAll("_"," ").replaceAll("-"," ").replace(/\b[a-z]/g, char=>char.toUpperCase());
  return raw;
}
