/* File Location: shivanyams/src/components/tools/generators/documents/DocumentGenerator.tsx
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: ada8d7928adf29b95f8d03f64788c5e57b083d05
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Local document assembly UI. SDK Button, Checkbox, Input, Select, Alert and FileTextIcon, UploadIcon, DownloadIcon, EyeIcon, EyeOffIcon; ToolIcon and two local field components. Reuses PdfWorkspace.css and ImageEditor.css, scoped document surface and post picker styles; SDK search input and buttons select stable post IDs by category, translated title, and incremental results. Post options omit dates and reuse the canonical CategoryBadge on the right, vertically centered, only in All Categories; titles wrap with natural row heights, left alignment and primary hover/focus colors. Search has scoped icon spacing and an accessible clear button that resets results and returns focus. Responsive/browser integration pending.
 */
"use client";

import { recordToolSuccess } from "../../../../lib/portal-activity";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Input, Select, FileTextIcon, UploadIcon, DownloadIcon, EyeIcon, EyeOffIcon, SearchIcon, ChevronDownIcon, ChevronUpIcon, CheckCircleIcon, CloseIcon } from "shivanya-ui";
import { usePortalLanguage } from "../../../portal/context/PortalLanguageContext";
import { CategoryBadge } from "../../../portal/category/CategoryGrid";
import { usePortalData, getLocalizedPostTitle, type Item } from "../../../portal/data/portal-data";
import { ToolIcon } from "../../icons";
import { titles } from "../../utilities";
import { pdfCopy } from "../../pdf/pdfCopy";
import "../../utilities.css";
import "../../images/image-editor/ImageEditor.css";
import "../../pdf/PdfWorkspace.css";

type Info = { count: number | null; encrypted: boolean; signed: boolean | null; passwordMatched: boolean };
type Settings = { compression: string; target: string; protection: string; newPassword: string; confirmation: string };
type Source = Settings & { id: number; file: File; kind: "pdf" | "jpeg" | "png"; info: Info; password: string; filenameMatched: boolean; pages: string; rotation: string; paper: string; width: string; height: string; split: boolean; removeSignatures: boolean };
type Output = { name: string; count: number; size: number; protectedOutput: boolean; unsigned: boolean; targetMet?: boolean; buffer?: ArrayBuffer };
type Reply = { ok: true; inspected?: boolean; items?: Info[]; buffer?: ArrayBuffer; count?: number; extension?: "pdf" | "zip"; documents?: Output[] } | { ok: false; error: string };
const MiB = 1024 * 1024;
const size = (n: number) => n >= MiB ? (n / MiB).toFixed(2) + " MB" : (n / 1024).toFixed(2) + " KB";
const defaults = (): Settings => ({ compression: "none", target: "500", protection: "keep", newPassword: "", confirmation: "" });
const copy = {
  en: { choose: "Choose documents", limit: "PDF, JPG, JPEG, PNG • Up to 10 files • 10 MB each • 40 MB total • 100 selected pages", fileError: "Select supported, readable files within the limits.", mode: "Output mode", combined: "One combined PDF", separate: "Separate PDFs (ZIP for multiple)", select: "Pages to include, in output order", selectHint: "Blank = all pages. Example: 3,1-2. Omit unwanted pages.", noRotation: "No rotation", originalPaper: "Original page size", split: "Split selected pages into individual PDFs", none: "No compression", protection: "Output protection", keep: "Keep original protection", unprotected: "Unprotected PDF", protect: "Set new PDF password", run: "Generate documents", originalFiles: "Source files", combinedSettings: "Combined output settings", downloadAll: "Download all", allowPlain: "Allow an unencrypted combined PDF from protected sources", image: "Image • 1 Page", validSettings: "Check page selections, dimensions, target sizes and passwords.", checklist: "Optional application document checklist", noRequirements: "No requirements have been published for this post.", document: "Document", photo: "Photo", signature: "Signature", original: "Original", photocopy: "Photocopy", copies: "Copies", quantity: "Quantity", source: "Read source post", sizeWarning: "Compression targets are per output PDF and best effort. Check readability; image orientation may need manual rotation.", privacy: "Files, passwords and results stay in this browser until reset or closing. ZIP is not encrypted; protection applies to each PDF inside." },
  mr: { choose: "दस्तऐवज निवडा", limit: "PDF, JPG, JPEG, PNG • कमाल 10 फाइल्स • प्रत्येकी 10 MB • एकूण 40 MB • 100 निवडलेली पाने", fileError: "मर्यादेत समर्थित व वाचनीय फाइल्स निवडा.", mode: "आउटपुट प्रकार", combined: "एकत्रित PDF", separate: "स्वतंत्र PDF (अनेक असल्यास ZIP)", select: "आउटपुट क्रमाने समाविष्ट करायची पाने", selectHint: "रिकामे = सर्व पाने. उदा. 3,1-2. नको असलेली पाने वगळा.", noRotation: "फिरवू नका", originalPaper: "मूळ पानाचा आकार", split: "निवडलेली पाने स्वतंत्र PDF मध्ये विभाजित करा", none: "कंप्रेशन नाही", protection: "आउटपुट संरक्षण", keep: "मूळ संरक्षण ठेवा", unprotected: "पासवर्डविरहित PDF", protect: "नवीन PDF पासवर्ड सेट करा", run: "दस्तऐवज तयार करा", originalFiles: "मूळ फाइल्स", combinedSettings: "एकत्रित आउटपुट सेटिंग्ज", downloadAll: "सर्व डाउनलोड करा", allowPlain: "संरक्षित फाइल्समधून पासवर्डविरहित एकत्रित PDF तयार करण्यास परवानगी", image: "प्रतिमा • 1 पान", validSettings: "पाने, आकार, लक्ष्य आकार व पासवर्ड तपासा.", checklist: "ऐच्छिक अर्ज दस्तऐवज यादी", noRequirements: "या पोस्टसाठी आवश्यकता प्रकाशित झालेल्या नाहीत.", document: "दस्तऐवज", photo: "फोटो", signature: "स्वाक्षरी", original: "मूळ", photocopy: "छायाप्रत", copies: "प्रती", quantity: "संख्या", source: "मूळ पोस्ट वाचा", sizeWarning: "प्रत्येक PDF चे लक्ष्य आकार शक्य तितके साध्य केले जातात. वाचनीयता तपासा; प्रतिमा स्वतः फिरवावी लागू शकते.", privacy: "फाइल्स, पासवर्ड आणि निकाल रीसेट करेपर्यंत किंवा टूल बंद करेपर्यंत ब्राउझरमध्ये राहतात. ZIP एन्क्रिप्ट केलेली नाही; संरक्षण प्रत्येक PDF ला लागू होते." },
  hi: { choose: "दस्तावेज़ चुनें", limit: "PDF, JPG, JPEG, PNG • अधिकतम 10 फाइलें • प्रत्येक 10 MB • कुल 40 MB • 100 चुने गए पेज", fileError: "सीमा के भीतर समर्थित और पढ़ने योग्य फाइलें चुनें।", mode: "आउटपुट प्रकार", combined: "एक संयुक्त PDF", separate: "अलग PDF (एकाधिक के लिए ZIP)", select: "आउटपुट क्रम में शामिल पेज", selectHint: "खाली = सभी पेज। जैसे 3,1-2। अनचाहे पेज छोड़ें।", noRotation: "न घुमाएँ", originalPaper: "मूल पेज का आकार", split: "चुने गए पेजों को अलग PDF में विभाजित करें", none: "कंप्रेशन नहीं", protection: "आउटपुट सुरक्षा", keep: "मूल सुरक्षा रखें", unprotected: "बिना पासवर्ड PDF", protect: "नया PDF पासवर्ड सेट करें", run: "दस्तावेज़ बनाएँ", originalFiles: "मूल फाइलें", combinedSettings: "संयुक्त आउटपुट सेटिंग्स", downloadAll: "सभी डाउनलोड करें", allowPlain: "संरक्षित फाइलों से बिना पासवर्ड संयुक्त PDF की अनुमति दें", image: "इमेज • 1 पेज", validSettings: "पेज, आकार, लक्ष्य आकार और पासवर्ड जाँचें।", checklist: "वैकल्पिक आवेदन दस्तावेज़ सूची", noRequirements: "इस पोस्ट के लिए आवश्यकताएँ प्रकाशित नहीं हुई हैं।", document: "दस्तावेज़", photo: "फोटो", signature: "हस्ताक्षर", original: "मूल", photocopy: "फोटोकॉपी", copies: "प्रतियाँ", quantity: "संख्या", source: "मूल पोस्ट पढ़ें", sizeWarning: "हर PDF का लक्ष्य आकार सर्वोत्तम प्रयास पर आधारित है। पठनीयता जाँचें; इमेज को स्वयं घुमाना पड़ सकता है।", privacy: "फाइलें, पासवर्ड और परिणाम रीसेट करने या टूल बंद करने तक ब्राउज़र में रहते हैं। ZIP एन्क्रिप्ट नहीं है; सुरक्षा प्रत्येक PDF पर लागू होती है।" },
} as const;
type Locale = keyof typeof copy;
type T = (typeof pdfCopy)[Locale];
type C = (typeof copy)[Locale];

const postSelectorCopy = {
  en: { category: "Select category", all: "All categories", job: "Jobs", examination: "Exams", scheme: "Schemes", guide: "Guides", post: "Select post", choose: "Search and select a post", search: "Search posts by title…", matches: "Matching posts", empty: "No posts found", hint: "Try another title or category.", more: "Show more", selected: "Selected post", clear: "Clear selected post", clearSearch: "Clear search", loading: "Loading published posts…", unavailable: "Some posts could not be loaded. Try again later." },
  mr: { category: "श्रेणी निवडा", all: "सर्व श्रेणी", job: "नोकऱ्या", examination: "परीक्षा", scheme: "योजना", guide: "मार्गदर्शिका", post: "पोस्ट निवडा", choose: "पोस्ट शोधा व निवडा", search: "शीर्षकानुसार पोस्ट शोधा…", matches: "जुळणाऱ्या पोस्ट", empty: "पोस्ट सापडल्या नाहीत", hint: "दुसरे शीर्षक किंवा श्रेणी वापरा.", more: "आणखी दाखवा", selected: "निवडलेली पोस्ट", clear: "निवडलेली पोस्ट काढा", clearSearch: "शोध साफ करा", loading: "प्रकाशित पोस्ट लोड होत आहेत…", unavailable: "काही पोस्ट लोड होऊ शकल्या नाहीत. नंतर पुन्हा प्रयत्न करा." },
  hi: { category: "श्रेणी चुनें", all: "सभी श्रेणियाँ", job: "नौकरियाँ", examination: "परीक्षाएँ", scheme: "योजनाएँ", guide: "मार्गदर्शिका", post: "पोस्ट चुनें", choose: "पोस्ट खोजें और चुनें", search: "शीर्षक से पोस्ट खोजें…", matches: "मिलने वाली पोस्ट", empty: "कोई पोस्ट नहीं मिली", hint: "दूसरा शीर्षक या श्रेणी आज़माएँ।", more: "और दिखाएँ", selected: "चुनी गई पोस्ट", clear: "चुनी गई पोस्ट हटाएँ", clearSearch: "खोज साफ़ करें", loading: "प्रकाशित पोस्ट लोड हो रही हैं…", unavailable: "कुछ पोस्ट लोड नहीं हो सकीं। बाद में फिर कोशिश करें।" },
} as const;
const checklistCategories = ["job", "examination", "scheme", "guide"] as const;
const POST_BATCH = 20;
function checklistCategory(type: string) {
  return type === "exam" ? "examination" : type;
}
function filterChecklistPosts(items: Item[], category: string, query: string) {
  const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase().trim();
  const words = normalize(query).split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  return items.filter(item => {
    const type = checklistCategory(item.type);
    if (!checklistCategories.some(key => key === type) || (category !== "all" && category !== type) || seen.has(item.id)) return false;
    const title = normalize([item.title, item.title_en, item.title_mr, item.title_hi].filter(Boolean).join(" "));
    if (!words.every(word => title.includes(word))) return false;
    seen.add(item.id);
    return true;
  });
}

function PasswordField({ label, value, change, t, disabled, current = false }: { label: string; value: string; change: (value: string) => void; t: T; disabled: boolean; current?: boolean }) {
  const [shown, setShown] = useState(false);
  return <Input label={label} fullWidth type={shown ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"} value={value} disabled={disabled} onChange={e => change(e.target.value)} endAddon={<button type="button" className="pdf-password-toggle" disabled={disabled} aria-label={shown ? t.hidePassword : t.showPassword} aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? <EyeOffIcon size={18} decorative /> : <EyeIcon size={18} decorative />}</button>} />;
}
function OutputSettings({ value, change, t, c, busy, combined = false }: { value: Settings; change: (patch: Partial<Settings>) => void; t: T; c: C; busy: boolean; combined?: boolean }) {
  return <>
    <div className="image-editor-fields">
      <Select label={t.compressionLevel} value={value.compression} disabled={busy} fullWidth options={[{value:"none",label:c.none},{value:"lossless",label:t.lossless},{value:"recommended",label:t.recommended},{value:"maximum",label:t.maximum},{value:"custom",label:t.customSize}]} onChange={e => change({compression:e.target.value})} />
      <Select label={c.protection} value={value.protection} disabled={busy} fullWidth options={[...(!combined ? [{value:"keep",label:c.keep}] : []),{value:"none",label:c.unprotected},{value:"new",label:c.protect}]} onChange={e => change({protection:e.target.value,newPassword:"",confirmation:""})} />
    </div>
    {value.compression === "custom" && <Input label={t.targetSize} type="number" min="1" max="10240" fullWidth disabled={busy} value={value.target} onChange={e => change({target:e.target.value})} />}
    {value.protection === "new" && <div className="image-editor-fields">
      <PasswordField label={t.newPassword} value={value.newPassword} change={newPassword => change({newPassword})} t={t} disabled={busy} />
      <PasswordField label={t.confirm} value={value.confirmation} change={confirmation => change({confirmation})} t={t} disabled={busy} />
    </div>}
  </>;
}

export function DocumentGenerator({ titleId, showTitle = true }: { titleId?: string; showTitle?: boolean }) {
  const { language } = usePortalLanguage();
  const locale: Locale = language === "mr" ? "mr" : language === "hi" ? "hi" : "en";
  const c = copy[locale], t = pdfCopy[locale];
  const { data } = usePortalData();
  const [postId, setPostId] = useState("");
  const [postCategory, setPostCategory] = useState("all");
  const [postQuery, setPostQuery] = useState("");
  const [postOpen, setPostOpen] = useState(false);
  const [postLimit, setPostLimit] = useState(POST_BATCH);
  const postSearchRef = useRef<HTMLInputElement>(null);
  const postControlId = useId();
  const [checked, setChecked] = useState<string[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [mode, setMode] = useState("separate");
  const [combined, setCombined] = useState<Settings>({...defaults(),protection:"none"});
  const [allowPlain, setAllowPlain] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ blob: Blob; count: number; extension: "pdf" | "zip"; documents: Output[] } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const sequence = useRef(0), generation = useRef(0);
  const cancel = useRef<(() => void) | null>(null);
  const invalidate = () => { setError(""); setResult(null); };
  useEffect(() => () => { generation.current++; cancel.current?.(); }, []);
  const pc = postSelectorCopy[locale];
  const eligible = useMemo(() => filterChecklistPosts(data.items, "all", ""), [data.items]);
  const matchingPosts = useMemo(() => filterChecklistPosts(eligible, postCategory, postQuery), [eligible, postCategory, postQuery]);
  const selectedPost = eligible.find(item => item.id === postId);
  const categoryLabel = (item: Item) => pc[checklistCategory(item.type) as typeof checklistCategories[number]];
  const categorySlug = (item: Item) => ({ job: "jobs", examination: "exams", scheme: "schemes", guide: "guides" } as const)[checklistCategory(item.type) as typeof checklistCategories[number]];
  const postLoadFailed = data.failedTypes?.some(type => checklistCategories.some(key => key === checklistCategory(type)) && (postCategory === "all" || postCategory === checklistCategory(type))) || (data.error && !data.failedTypes?.length);
  useEffect(() => { if (postOpen) postSearchRef.current?.focus(); }, [postOpen]);
  function clearPost() { setPostId(""); setChecked([]); setPostQuery(""); setPostLimit(POST_BATCH); }
  function closePostPicker() { setPostOpen(false); document.getElementById(postControlId)?.focus(); }
  const local = (value: { [key: string]: unknown }, prefix: string) => [locale,"en","mr","hi"].map(key => value[prefix+"_"+key]).find(v => typeof v === "string" && v.trim()) as string | undefined;
  const requirements = selectedPost ? [
    ...(selectedPost.required_documents ?? []).map((d,i) => ({ id:"d"+i, title:local(d,"name") || c.document, detail:[d.requirement,d.original_required === true ? c.original : "",d.photocopy_required === true ? c.photocopy : "",d.number_of_copies != null ? c.copies+": "+d.number_of_copies : "",d.quantity != null ? c.quantity+": "+d.quantity : "",local(d,"description"),local(d,"instructions")].filter(Boolean).join(" · ") })),
    ...(selectedPost.photo_requirements ?? []).map((d,i) => ({ id:"p"+i, title:d.photo_type || c.photo, detail:[d.photo_size,d.photo_quantity != null ? c.quantity+": "+d.photo_quantity : "",d.photo_background,d.other_specifications,local(d,"instructions")].filter(Boolean).join(" · ") })),
    ...(selectedPost.signature_requirements ?? []).map((d,i) => ({ id:"s"+i, title:d.signature_type || c.signature, detail:[d.signature_format,d.signature_size,d.other_specifications,local(d,"instructions")].filter(Boolean).join(" · ") })),
  ] : [];
  const anyEncrypted = sources.some(row => row.info.encrypted);
  const ready = sources.length > 0 && sources.every(row => row.info.count !== null && (!row.info.encrypted || row.info.passwordMatched) && (!row.info.signed || row.removeSignatures));
  const errors: Record<string,string> = {file:c.fileError,files:c.fileError,pages:t.pagesError,count:t.count,dimensions:t.dimensions,password:t.passwordError,unlock:t.unlock,signatureConsent:t.signatureConsent,signatureUnsupported:t.signatureUnsupported,compressionSettings:t.compressionSettings,mergeProtectionConsent:t.mergeProtectionConsent,engine:t.engine,timeout:t.timeout,output:t.output,processing:t.failed};
  const patch = (id: number, value: Partial<Source>) => { setSources(old => old.map(row => row.id === id ? {...row,...value} : row)); invalidate(); };
  function run(payload: Record<string,unknown>, buffers: ArrayBuffer[]): Promise<Extract<Reply,{ok:true}>> {
    return new Promise((resolve,reject) => {
      const worker = new Worker("/pdf-engine/worker.js");
      const stop = () => { window.clearTimeout(timer); worker.terminate(); if (cancel.current === abort) cancel.current = null; };
      const abort = () => { stop(); reject(new Error("cancelled")); };
      const timer = window.setTimeout(() => { stop(); reject(new Error("timeout")); }, 180_000);
      cancel.current = abort;
      worker.onmessage = (event: MessageEvent<Reply>) => { stop(); if (event.data.ok) resolve(event.data); else reject(new Error(event.data.error)); };
      worker.onerror = worker.onmessageerror = () => { stop(); reject(new Error("engine")); };
      try { worker.postMessage({tool:"document-generator",...payload,files:buffers},buffers); } catch { stop(); reject(new Error("engine")); }
    });
  }
  function reset() {
    generation.current++; cancel.current?.(); setSources([]); setMode("separate"); setCombined({...defaults(),protection:"none"}); setAllowPlain(false); setBusy(false); clearPost(); setPostCategory("all"); setPostOpen(false); invalidate(); if(input.current) input.current.value="";
  }
  async function choose(files: File[]) {
    if (busy || !files.length) return;
    invalidate(); setBusy(true); const id = ++generation.current;
    try {
      if (sources.length + files.length > 10 || [...sources.map(row=>row.file),...files].reduce((n,f)=>n+f.size,0)>40*MiB) throw new Error("files");
      const incoming: Source[] = files.map(file => {
        const kind = /\.pdf$/i.test(file.name) ? "pdf" : /\.png$/i.test(file.name) ? "png" : /\.jpe?g$/i.test(file.name) ? "jpeg" : null;
        if (!kind || !file.size || file.size > 10*MiB) throw new Error("file");
        return {...defaults(),id:++sequence.current,file,kind,info:{count:null,encrypted:false,signed:null,passwordMatched:false},password:kind==="pdf"?file.name.replace(/\.pdf$/i,""):"",filenameMatched:false,pages:"",rotation:"0",paper:"original",width:"210",height:"297",split:false,removeSignatures:false};
      });
      const buffers = await Promise.all(incoming.map(row=>row.file.arrayBuffer())); if(id!==generation.current)return;
      const reply = await run({inspect:true,sources:incoming.map(row=>({kind:row.kind,password:row.password}))},buffers);
      if(id!==generation.current)return;
      if(reply.items?.length!==incoming.length)throw new Error("processing");
      setSources(old=>[...old,...incoming.map((row,i)=>{const info=reply.items![i];return {...row,info,password:info.passwordMatched?row.password:"",filenameMatched:info.passwordMatched};})]); setAllowPlain(false);
    } catch(e) { if(id===generation.current)setError(e instanceof Error?e.message:"processing"); } finally { if(id===generation.current)setBusy(false); }
  }
  async function verify(row: Source) {
    if(busy)return; invalidate();setBusy(true); const id=++generation.current;
    try {
      const buffer=await row.file.arrayBuffer();if(id!==generation.current)return;
      const reply=await run({inspect:true,sources:[{kind:row.kind,password:row.password}]},[buffer]);if(id!==generation.current)return;
      const info=reply.items?.[0];if(!info)throw new Error("processing");
      patch(row.id,{info,filenameMatched:false,removeSignatures:false});if(!info.passwordMatched)setError("unlock");
    } catch(e){if(id===generation.current)setError(e instanceof Error?e.message:"processing");}finally{if(id===generation.current)setBusy(false);}
  }
  function move(index: number, delta: number) { if(busy||index+delta<0||index+delta>=sources.length)return;setSources(old=>{const next=[...old];[next[index],next[index+delta]]=[next[index+delta],next[index]];return next;});invalidate(); }
  const settingsValid = (v: Settings) => (v.protection !== "new" || !!v.newPassword && v.newPassword === v.confirmation && !v.newPassword.includes("\0") && new TextEncoder().encode(v.newPassword).length <= 127) && (v.compression !== "custom" || Number.isSafeInteger(Number(v.target)*1024) && Number(v.target)>=1 && Number(v.target)<=10240);
  const validOutputSettings = mode==="combined" ? settingsValid(combined) : sources.every(settingsValid);
  const canGenerate = ready && validOutputSettings && (mode!=="combined" || !anyEncrypted || combined.protection==="new" || allowPlain);
  async function generate(event: FormEvent) {
    event.preventDefault();if(busy||!canGenerate)return;invalidate();setBusy(true);const id=++generation.current;
    try {
      const buffers=await Promise.all(sources.map(row=>row.file.arrayBuffer()));if(id!==generation.current)return;
      const requestSources=sources.map(({kind,password,pages,rotation,paper,width,height,split,removeSignatures,compression,target,protection,newPassword,confirmation})=>({kind,password,pages,rotation,paper,width,height,split:mode==="separate"&&split,removeSignatures,compression,targetBytes:Number(target)*1024,protection,newPassword,confirmation}));
      const reply=await run({sources:requestSources,outputMode:mode,combined:{...combined,targetBytes:Number(combined.target)*1024},allowUnprotectedMerge:allowPlain},buffers);
      if(id!==generation.current)return;if(!reply.buffer||!reply.documents?.length||!reply.extension||!reply.count)throw new Error("processing");
      setResult({blob:new Blob([reply.buffer],{type:reply.extension==="zip"?"application/zip":"application/pdf"}),count:reply.count,extension:reply.extension,documents:reply.documents});
      recordToolSuccess("document-generator");
    }catch(e){if(id===generation.current)setError(e instanceof Error?e.message:"processing");}finally{if(id===generation.current)setBusy(false);}
  }
  function download(blob: Blob, name: string) { const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download=name;document.body.appendChild(link);try{link.click();}finally{link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);} }

  return <section className="utility-work panel image-editor-maker pdf-workspace document-generator-workspace" aria-busy={busy}>
    {showTitle && <h2 id={titleId} className="utility-work-title"><ToolIcon toolKey="document-generator" />{titles["document-generator"][locale==="mr"?1:locale==="hi"?2:0]}</h2>}
    <section className="image-editor-panel">
      <h3 className="image-editor-panel-heading">{c.checklist}</h3>
      <div className="document-post-picker" onKeyDown={event => { if (event.key === "Escape" && postOpen) { event.preventDefault(); event.stopPropagation(); closePostPicker(); } }}>
        <Select label={pc.category} fullWidth value={postCategory} disabled={busy} options={[{value:"all",label:pc.all},...checklistCategories.map(value=>({value,label:pc[value]}))]} onChange={event=>{setPostCategory(event.target.value);clearPost();setPostOpen(true);}} />
        <span id={postControlId+"-label"} className="shivanya-input-label">{pc.post}</span>
        <Button id={postControlId} type="button" variant="outline" fullWidth className="document-post-trigger" disabled={busy} aria-labelledby={postControlId+"-label "+postControlId+"-value"} aria-expanded={postOpen} aria-controls={postControlId+"-results"} endIcon={postOpen?<ChevronUpIcon size={18} decorative/>:<ChevronDownIcon size={18} decorative/>} onClick={()=>{if(postOpen){closePostPicker();}else{setPostQuery("");setPostLimit(POST_BATCH);setPostOpen(true);}}}>
          <span id={postControlId+"-value"}>{selectedPost?getLocalizedPostTitle(selectedPost,locale):pc.choose}</span>
        </Button>
        <div id={postControlId+"-results"} className="document-post-results" hidden={!postOpen}>
          {postOpen&&<>
            <Input ref={postSearchRef} fullWidth type="text" inputMode="search" role="searchbox" autoComplete="off" aria-label={pc.search} placeholder={pc.search} value={postQuery} disabled={busy} leftIcon={<SearchIcon size={18} decorative/>} endAddon={postQuery ? <Button type="button" variant="ghost" size="xs" className="document-post-search-clear" disabled={busy} aria-label={pc.clearSearch} onMouseDown={event=>event.preventDefault()} onClick={()=>{setPostQuery("");setPostLimit(POST_BATCH);postSearchRef.current?.focus();}}><CloseIcon size={16} decorative/></Button> : undefined} onChange={event=>{setPostQuery(event.target.value);setPostLimit(POST_BATCH);}} />
            <p className="image-editor-hint" role="status">{data.loading?pc.loading:pc.matches+": "+matchingPosts.length}</p>
            {postLoadFailed&&<p className="image-editor-hint" role="status">{pc.unavailable}</p>}
            <div className="document-post-list">
              {matchingPosts.slice(0,postLimit).map(item=><Button key={item.id} type="button" variant={item.id===postId?"soft-primary":"ghost"} fullWidth className="document-post-option" disabled={busy} aria-pressed={item.id===postId} endIcon={item.id===postId?<CheckCircleIcon size={18} color="success" decorative/>:undefined} onClick={()=>{if(postId!==item.id)setChecked([]);setPostId(item.id);setPostQuery("");setPostLimit(POST_BATCH);closePostPicker();}}>
                <span className="document-post-option-text"><strong>{getLocalizedPostTitle(item,locale)}</strong>{postCategory === "all" && <CategoryBadge category={categorySlug(item)} label={categoryLabel(item)} />}</span>
              </Button>)}
              {!data.loading&&!matchingPosts.length&&<div className="document-post-empty"><strong>{pc.empty}</strong><p className="image-editor-hint">{pc.hint}</p></div>}
              {matchingPosts.length>postLimit&&<Button type="button" variant="outline" fullWidth size="sm" disabled={busy} onClick={()=>setPostLimit(n=>n+POST_BATCH)}>{pc.more} ({Math.min(POST_BATCH,matchingPosts.length-postLimit)})</Button>}
            </div>
          </>}
        </div>
        {selectedPost&&<div className="pdf-file-row">
          <CheckCircleIcon size={20} color="success" decorative/>
          <div className="pdf-file-name"><small>{pc.selected}</small><strong>{getLocalizedPostTitle(selectedPost,locale)}</strong><small>{categoryLabel(selectedPost)}</small></div>
          <Button type="button" variant="outline" size="sm" disabled={busy} aria-label={pc.clear} onClick={()=>{clearPost();setPostOpen(true);}}><CloseIcon size={16} decorative/></Button>
        </div>}
      </div>
      {selectedPost && <>{requirements.length ? requirements.map(item=><div key={item.id}><Checkbox size="sm" label={item.title} checked={checked.includes(item.id)} onChange={e=>setChecked(old=>e.target.checked?[...old,item.id]:old.filter(v=>v!==item.id))}/>{item.detail&&<p className="image-editor-hint">{item.detail}</p>}</div>) : <p className="image-editor-hint">{c.noRequirements}</p>}
        {selectedPost.slug && <a href={"/"+({job:"jobs",scheme:"schemes",examination:"exams",exam:"exams",guide:"guides"} as Record<string,string>)[selectedPost.type]+"/"+encodeURIComponent(selectedPost.slug)} target="_blank" rel="noopener noreferrer">{c.source}</a>}
      </>}
    </section>
    <section className="image-editor-panel pdf-upload-panel">
      <h3 className="image-editor-panel-heading"><UploadIcon size={18} decorative />{c.choose}</h3>
      <div className="pdf-dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void choose(Array.from(e.dataTransfer.files));}}>
        <FileTextIcon size={32} color="danger" decorative />
        <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" multiple hidden disabled={busy} onChange={e=>{const files=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";void choose(files);}} />
        <Button type="button" disabled={busy} onClick={()=>input.current?.click()}>{c.choose}</Button>
        <p className="image-editor-hint">{c.limit}</p>
      </div>
      <p className="image-editor-hint">{c.originalFiles}: {sources.length} · {size(sources.reduce((n,row)=>n+row.file.size,0))}</p>
    </section>
    <form className="image-editor-settings image-editor-panel" onSubmit={generate} noValidate>
      <Select label={c.mode} fullWidth disabled={busy} value={mode} options={[{value:"separate",label:c.separate},{value:"combined",label:c.combined}]} onChange={e=>{setMode(e.target.value);setAllowPlain(false);invalidate();}} />
      {sources.map((row,index)=><div className="image-editor-setting-group" key={row.id}>
        <div className="pdf-file-row">
          <FileTextIcon size={20} color={row.kind==="pdf"?"danger":"current"} decorative />
          <div className="pdf-file-name"><strong>{index+1}. {row.file.name}</strong><small>{row.kind.toUpperCase()} · {size(row.file.size)} · {row.info.count===null?t.pagesLocked:row.info.count+" "+(row.info.count===1?t.page:t.pages)}</small><small>{row.info.encrypted?t.encrypted:t.unencrypted} · {row.info.signed===null?t.signatureUnknown:row.info.signed?t.signed:t.notSigned}</small></div>
          <div className="pdf-file-actions"><Button size="sm" type="button" variant="outline" disabled={busy||index===0} aria-label={t.up} onClick={()=>move(index,-1)}>↑</Button><Button size="sm" type="button" variant="outline" disabled={busy||index===sources.length-1} aria-label={t.down} onClick={()=>move(index,1)}>↓</Button><Button size="sm" type="button" variant="outline" disabled={busy} aria-label={t.delete} onClick={()=>{setSources(old=>old.filter(item=>item.id!==row.id));setAllowPlain(false);invalidate();}}>×</Button></div>
        </div>
        {row.info.encrypted && <><div className="pdf-password-verify-row"><PasswordField label={t.currentPassword} current value={row.password} t={t} disabled={busy} change={password=>patch(row.id,{password,filenameMatched:false,removeSignatures:false,info:{...row.info,count:null,signed:null,passwordMatched:false}})}/>{!row.info.passwordMatched&&<Button type="button" variant="primary" disabled={busy} onClick={()=>void verify(row)}>{t.verifyPassword}</Button>}</div>{row.info.passwordMatched&&<p className="image-editor-success">{row.filenameMatched?t.filenameMatched:t.passwordVerified}</p>}</>}
        {row.info.count!==null && (!row.info.encrypted||row.info.passwordMatched) && <>
          {row.info.count>1&&<><Input label={c.select} placeholder="3,1-2" fullWidth disabled={busy} value={row.pages} onChange={e=>patch(row.id,{pages:e.target.value})}/><p className="image-editor-hint">{c.selectHint}</p></>}
          <div className="image-editor-fields">
            <Select label={t.rotation} fullWidth disabled={busy} value={row.rotation} options={[{value:"0",label:c.noRotation},{value:"270",label:t.rotateLeft},{value:"180",label:t.rotateHalf},{value:"90",label:t.rotateRight}]} onChange={e=>patch(row.id,{rotation:e.target.value})}/>
            <Select label={t.preset} fullWidth disabled={busy} value={row.paper} options={[{value:"original",label:c.originalPaper},...["A4","A5","A3","Letter","Legal"].map(value=>({value,label:value})),{value:"custom",label:t.custom}]} onChange={e=>patch(row.id,{paper:e.target.value})}/>
          </div>
          {row.paper==="custom"&&<div className="image-editor-fields"><Input label={t.width} type="number" fullWidth disabled={busy} value={row.width} onChange={e=>patch(row.id,{width:e.target.value})}/><Input label={t.height} type="number" fullWidth disabled={busy} value={row.height} onChange={e=>patch(row.id,{height:e.target.value})}/></div>}
          {mode==="separate"&&row.info.count>1&&<Checkbox size="sm" label={c.split} checked={row.split} disabled={busy} onChange={e=>patch(row.id,{split:e.target.checked})}/>}
          {mode==="separate"&&<OutputSettings value={row} change={value=>patch(row.id,value)} t={t} c={c} busy={busy}/>}
          {row.info.signed&&<><Alert color="warning" size="sm">{t.pageSigned}</Alert><Checkbox size="sm" label={t.removeSignatures} checked={row.removeSignatures} disabled={busy} onChange={e=>patch(row.id,{removeSignatures:e.target.checked})}/></>}
        </>}
      </div>)}
      {mode==="combined"&&sources.length>0&&<div className="image-editor-setting-group"><strong>{c.combinedSettings}</strong><OutputSettings combined value={combined} change={value=>{setCombined(old=>({...old,...value}));setAllowPlain(false);invalidate();}} t={t} c={c} busy={busy}/>{anyEncrypted&&combined.protection==="none"&&<Checkbox size="sm" label={c.allowPlain} checked={allowPlain} disabled={busy} onChange={e=>{setAllowPlain(e.target.checked);invalidate();}}/>}</div>}
      <p className="image-editor-hint">{t.structure}</p><p className="image-editor-hint">{c.sizeWarning}</p>
      {ready&&!validOutputSettings&&<Alert color="warning" size="sm">{c.validSettings}</Alert>}
      {error&&<Alert color="danger" size="sm">{errors[error]||t.failed}</Alert>}
      <div className="image-editor-output-row"><Button type="button" variant="outline" fullWidth onClick={reset}>{t.reset}</Button><Button type="submit" fullWidth variant="primary" disabled={busy||!canGenerate}>{busy?t.processing:c.run}</Button></div>
    </form>
    {result&&<section className="image-editor-panel image-editor-result pdf-result-panel">
      <h3 className="image-editor-panel-heading"><FileTextIcon size={18} color="danger" decorative/>{t.result}</h3>
      <p className="image-editor-success" role="status">{t.ready} · {result.count} {t.pages} · {size(result.blob.size)}</p>
      {result.documents.map(row=><div className="pdf-file-row" key={row.name}><FileTextIcon size={20} color="danger" decorative/><div className="pdf-file-name"><strong>{row.name}</strong><small>{row.count} {t.pages} · {size(row.size)} · {row.protectedOutput?t.encrypted:t.unencrypted}</small>{row.unsigned&&<small>{t.unsignedResult}</small>}{row.targetMet!==undefined&&<small>{row.targetMet?t.targetMet:t.targetMissed}</small>}</div><Button type="button" size="sm" variant="outline" onClick={()=>download(row.buffer?new Blob([row.buffer],{type:"application/pdf"}):result.blob,row.name)}>{t.download}</Button></div>)}
      <Button type="button" fullWidth startIcon={<DownloadIcon size={18} decorative/>} onClick={()=>download(result.blob,result.extension==="zip"?"documents.zip":result.documents[0].name)}>{c.downloadAll} {result.extension.toUpperCase()}</Button>
    </section>}
    <p className="image-editor-hint">{c.privacy}</p>
  </section>;
}
