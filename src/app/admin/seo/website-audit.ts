// Read-only browser audit. Samples public same-origin pages; never treats missing evidence as a pass.
export type AuditStatus = "passed" | "warning" | "failed" | "critical" | "not applicable" | "not verified";
type Evidence = { status: AuditStatus; detail: string };
type Rule = { id: string; label: string };
type Group = { label: string; weight: number; rules: Rule[] };
const rules = (entries: [string, string][]): Rule[] => entries.map(([id, label]) => ({ id, label }));
export const groups: Group[] = [
  { label: "Technical SEO", weight: 15, rules: rules([
    ["home", "Homepage HTTP response"], ["html", "Sample pages return HTML"], ["title", "Rendered title present"], ["description", "Rendered description present"], ["canonical", "Canonical matches requested URL"], ["h1", "Visible document H1 markup"], ["lang", "Document language declared"], ["viewport", "Mobile viewport declared"], ["charset", "Character encoding"], ["favicon", "Favicon declared"], ["redirect", "Canonical host redirects"], ["error", "Genuine 404/410 behavior"],
  ]) },
  { label: "Crawling and indexing", weight: 15, rules: rules([
    ["robots", "Robots.txt accessible"], ["robotsSitemap", "Robots declares sitemap"], ["sitemap", "XML sitemap accessible and valid"], ["sitemapLimit", "Sitemap URL limit"], ["sitemapOrigin", "Sitemap canonical origin"], ["sitemapPrivate", "No private URLs in sitemap"], ["sampleNoindex", "Sample pages not unintentionally noindexed"], ["sitemapCoverage", "All eligible URLs included"], ["googleIndex", "Google indexing coverage"], ["crawlerLogs", "Verified search crawler behavior"],
  ]) },
  { label: "Performance and Core Web Vitals", weight: 15, rules: rules([
    ["lcp", "Field LCP ≤ 2.5 seconds"], ["inp", "Field INP ≤ 200 milliseconds"], ["cls", "Field CLS ≤ 0.1"], ["ttfb", "Server response timing"], ["payload", "HTML and RSC payload"], ["assets", "JavaScript and CSS costs"], ["cache", "Cache effectiveness"], ["images", "Image optimization"],
  ]) },
  { label: "Mobile usability", weight: 10, rules: rules([
    ["responsive", "Responsive layouts"], ["overflow", "No horizontal overflow"], ["touch", "Touch target usability"], ["text", "Readable font sizing"], ["mobileParity", "Mobile content parity"], ["interstitial", "No intrusive interstitials"],
  ]) },
  { label: "Website architecture", weight: 10, rules: rules([
    ["navigation", "Crawlable navigation links"], ["internal", "Sample internal links"], ["breadcrumb", "Breadcrumb navigation"], ["orphan", "Orphan page detection"], ["depth", "Click depth"], ["pagination", "Category pagination discovery"], ["broken", "Internal and external link health"], ["taxonomy", "Useful category structure"],
  ]) },
  { label: "Structured data infrastructure", weight: 10, rules: rules([
    ["jsonld", "Sample JSON-LD parses"], ["organization", "Organization identity"], ["website", "WebSite markup"], ["article", "Editorial schema"], ["job", "Eligible JobPosting markup"], ["video", "Eligible VideoObject markup"], ["schema", "Rich result validation and content parity"],
  ]) },
  { label: "Multilingual SEO", weight: 10, rules: rules([
    ["localeUrls", "Independently indexable locale URLs"], ["hreflang", "Reciprocal language alternates"], ["localeCanonical", "Self-canonical localized pages"], ["localeSitemap", "Locale discovery and sitemap"], ["localeParity", "Complete translations"], ["localeQuality", "Editorial translation accuracy"],
  ]) },
  { label: "Security and reliability", weight: 5, rules: rules([
    ["https", "HTTPS origin"], ["hsts", "HSTS response header"], ["nosniff", "Content type protection"], ["private", "Private-page noindex and authorization"], ["mixed", "No insecure resource references in sample"], ["availability", "Availability over time"], ["errors", "Server error monitoring"],
  ]) },
  { label: "Website authority and credibility", weight: 5, rules: rules([
    ["about", "About page accessible"], ["contact", "Contact page accessible"], ["privacy", "Privacy page accessible"], ["disclaimer", "Disclaimer page accessible"], ["editorial", "Editorial policy and corrections"], ["author", "Author attribution"], ["sources", "Primary source accuracy"], ["backlinks", "Relevant reputable backlinks"],
  ]) },
  { label: "Duplicate content and URL management", weight: 5, rules: rules([
    ["duplicateSitemap", "No duplicate sitemap URLs"], ["duplicateTitle", "Distinct sample titles"], ["duplicateDesc", "Distinct sample descriptions"], ["parameters", "Query parameter canonicalization"], ["trailing", "Trailing slash consistency"], ["legacy", "Legacy URL redirects"], ["duplicates", "Duplicate content review"], ["expired", "Expired and removed content handling"],
  ]) },
];
export type AuditRow = Rule & Evidence & { group: string; weight: number };
export type AuditMode = "quick"|"full";
export type AuditProgress = {completed:number;total:number;phase:string};
export type AuditReport = { mode:AuditMode; planned:number; rows: AuditRow[]; score: number | null; coverage: number; sampled: number; sitemapCount: number | null; checkedAt: string; origin: string };
type Page = { url: URL; response: Response; doc: Document | null; htmlBytes:number; headerMs:number };
const isPrivate = (path: string) => /^\/(admin|staff|saved|ledger|search|tags|unsubscribe)(\/|$)/i.test(path) || /^\/jobs\/related(\/|$)/i.test(path);
const category = /^\/(jobs|schemes|exams|admit-cards|results|guides|videos|tools)(\/|$)/;
const meta = (doc: Document, name: string) => doc.querySelector<HTMLMetaElement>('meta[name="' + name + '"]')?.content.trim() || "";
const canonical = (doc: Document) => Array.from(doc.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]')).map(link => link.getAttribute("href") || "");
const normalize = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
async function request(url: URL, signal: AbortSignal) {
  return fetch(url, { credentials: "omit", cache: "no-store", redirect: "error", signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]) });
}
const pendingEvidence:Record<string,string>={
  "redirect": "Requires production alternate-host redirect probes; local same-origin sampling cannot verify this.",
  "sitemapCoverage": "Compare all eligible published canonical URLs against the complete sitemap set.",
  "googleIndex": "Requires an All known pages Search Console snapshot for this audit origin; totals alone cannot prove every eligible page is indexed.",
  "crawlerLogs": "Requires verified crawler identity and server access logs.",
  "lcp": "Requires same-origin mobile CrUX p75 LCP.",
  "inp": "Requires same-origin mobile CrUX p75 INP.",
  "cls": "Requires same-origin mobile CrUX p75 CLS.",
  "ttfb": "Requires repeated server response timing measurements or matching field evidence.",
  "payload": "Requires measured HTML and RSC transfer sizes against performance budgets.",
  "assets": "Requires browser network resource measurements for JavaScript and CSS.",
  "cache": "Requires cache hit/miss and response timing evidence.",
  "images": "Requires image dimensions, encoding and transfer-size inspection.",
  "responsive": "Requires real browser layout checks at multiple viewport widths.",
  "overflow": "Requires browser scrollWidth versus viewport checks.",
  "touch": "Requires rendered target size and spacing measurements.",
  "text": "Requires computed font sizes at mobile viewport.",
  "mobileParity": "Requires comparison of rendered mobile and desktop content.",
  "interstitial": "Requires browser observation of overlays and navigation.",
  "orphan": "Requires complete link graph and eligible URL inventory.",
  "depth": "Requires crawl graph and shortest navigation paths.",
  "pagination": "Requires category page traversal and pagination link verification.",
  "broken": "Requires bounded link crawl and HTTP status validation.",
  "taxonomy": "Requires editorial review of category organization.",
  "article": "Requires eligible editorial page schema and content parity checks.",
  "job": "Requires eligible job schema and live vacancy/date validation.",
  "video": "Requires eligible video schema and playback/content checks.",
  "schema": "Requires structured data validation against rendered content.",
  "localeUrls": "Requires enabled locale URL inventory and indexability verification.",
  "hreflang": "Requires reciprocal alternates across enabled locales.",
  "localeCanonical": "Requires localized URL canonical checks.",
  "localeSitemap": "Requires localized sitemap and discovery verification.",
  "localeParity": "Requires comparison of complete translated content.",
  "localeQuality": "Requires human bilingual factual review.",
  "private": "Requires unauthenticated and authorized route tests plus noindex evidence.",
  "availability": "Requires uptime history, not a single request.",
  "errors": "Requires server and application error logs.",
  "author": "Requires visible attribution and author identity review.",
  "sources": "Requires verification against primary official notices.",
  "backlinks": "Requires backlink source data and reputation review.",
  "parameters": "Requires representative query-parameter canonical tests.",
  "trailing": "Requires slash variant redirect and canonical tests.",
  "legacy": "Requires known old-to-new URL mapping and redirect tests.",
  "duplicates": "Requires current catalogue-wide content audit and editorial review.",
  "expired": "Requires expired and removed post policy and HTTP behavior verification."
};
export async function runWebsiteAudit(signal: AbortSignal, mode:AuditMode="quick", onProgress?:(progress:AuditProgress)=>void): Promise<AuditReport> {
  onProgress?.({completed:0,total:0,phase:"Reading robots and sitemap"});
  const origin = window.location.origin;
  const evidence = new Map<string, Evidence>();
  const mark = (id: string, pass: boolean, detail: string, severity: AuditStatus = "failed") => evidence.set(id, { status: pass ? "passed" : severity, detail });
  const uncertain = (id: string, detail: string) => evidence.set(id, { status: "not verified", detail });
  const parser = new DOMParser();
  const paths = ["/", "/about", "/contact", "/privacy", "/disclaimer"];
  const urls: URL[] = [];
  let sitemapCount: number | null = null;
  let robotText = "";
  try {
    const response = await request(new URL("/robots.txt", origin), signal);
    robotText = await response.text();
    mark("robots", response.ok && /^\s*user-agent\s*:/im.test(robotText), "HTTP " + response.status);
    if (response.ok) mark("robotsSitemap", /^\s*sitemap\s*:\s*https?:\/\/\S+/im.test(robotText), "Sitemap directive in robots.txt");
  } catch { uncertain("robots", "Request could not be completed."); }
  try {
    const response = await request(new URL("/sitemap.xml", origin), signal);
    const xml = parser.parseFromString(await response.text(), "application/xml");
    const locs = Array.from(xml.getElementsByTagNameNS("*", "loc")).map(node => node.textContent?.trim() || "");
    const valid = response.ok && xml.documentElement.localName === "urlset" && !xml.getElementsByTagName("parsererror").length && locs.length > 0;
    if (xml.documentElement.localName === "sitemapindex") uncertain("sitemap", "Sitemap index requires a full multi-file audit.");
    else mark("sitemap", valid, "HTTP " + response.status + "; " + locs.length + " entries", "critical");
    if (valid) {
      sitemapCount = locs.length;
      mark("sitemapLimit", locs.length <= 50000, locs.length + " URLs");
      mark("duplicateSitemap", new Set(locs).size === locs.length, "Compared literal sitemap locations");
      let malformed = 0;
      for (const loc of locs) {
        try { const url = new URL(loc); if (!/^https?:$/.test(url.protocol) || url.username || url.password) malformed++; else urls.push(url); } catch { malformed++; }
      }
      mark("sitemapOrigin", malformed === 0 && urls.every(url => url.origin === origin), "Compared with current audit origin", "warning");
      mark("sitemapPrivate", urls.every(url => !isPrivate(url.pathname)), "Checked listed paths", "critical");
      const safe = urls.filter(url => url.origin === origin && category.test(url.pathname) && !url.search && !url.hash && !isPrivate(url.pathname));
      for (const kind of ["jobs", "schemes", "exams", "admit-cards", "results", "guides", "videos", "tools"]) {
        const list = safe.find(url => url.pathname === "/" + kind);
        const detail = safe.find(url => url.pathname.startsWith("/" + kind + "/"));
        if (list) paths.push(list.pathname);
        if (detail) paths.push(detail.pathname);
      }
    }
  } catch { uncertain("sitemap", "Request or XML parsing unavailable."); }
  const pages: Page[] = [];
  const sitemapPaths=urls.filter(url=>url.origin===origin&&!url.username&&!url.password&&!url.search&&!url.hash&&!isPrivate(url.pathname)).map(url=>url.pathname);
  if(mode==="full"&&(!sitemapCount||!sitemapPaths.length))throw new Error("Full audit requires a valid same-origin sitemap.");
  const sample=mode==="full"?[...new Set(sitemapPaths)]:[...new Set(paths)].slice(0,21);
  // Current browser implementation retains parsed HTML; bound memory and request volume.
  if(mode==="full"&&sample.length>2000)throw new Error("Browser full audit supports up to 2,000 URLs. Larger sites require a persistent server-side batch crawler.");
  const concurrency=mode==="full"?2:3;
  onProgress?.({completed:0,total:sample.length,phase:"Checking public pages"});
  for (let i = 0; i < sample.length && !signal.aborted; i += concurrency) {
    await Promise.all(sample.slice(i, i + concurrency).map(async path => {
      const url = new URL(path, origin);
      try {
        const started=performance.now();
        const response = await request(url, signal);
        const headerMs=performance.now()-started;
        const markup=response.headers.get("content-type")?.includes("text/html")?await response.text():"";
        const doc=markup?parser.parseFromString(markup,"text/html"):null;
        pages.push({url,response,doc,htmlBytes:new TextEncoder().encode(markup).length,headerMs});
      } catch { /* Missing samples are not successful results. */ }
    }));
    onProgress?.({completed:Math.min(i+concurrency,sample.length),total:sample.length,phase:"Checking public pages"});
    if(mode==="full"&&i+concurrency<sample.length)await new Promise<void>(resolve=>setTimeout(resolve,150));
  }
  if (signal.aborted) throw new DOMException("Audit cancelled", "AbortError");
  onProgress?.({completed:sample.length,total:sample.length,phase:"Evaluating audit rules"});
  const complete = pages.length === sample.length;
  const html = pages.filter(page => page.response.ok && page.doc);
  const all = (id: string, check: (page: Page) => boolean, detail: string, severity: AuditStatus = "failed") => {
    if (!complete || !pages.length) uncertain(id, "Only " + pages.length + " of " + sample.length + " requests completed.");
    else mark(id, pages.every(check), detail + " (" + pages.length + (mode==="full"?" sitemap pages":" sampled pages") + ")", severity);
  };
  const root = pages.find(page => page.url.pathname === "/");
  try {
    const missing = await request(new URL("/__shivanyams_audit_missing_"+crypto.randomUUID(),origin),signal);
    mark("error", missing.status===404||missing.status===410, "Unique nonexistent public URL returned HTTP "+missing.status, "warning");
  } catch { uncertain("error","Missing-page HTTP probe unavailable."); }
  if(signal.aborted) throw new DOMException("Audit cancelled","AbortError");
  const details=html.filter(page=>category.test(page.url.pathname)&&page.url.pathname.split("/").filter(Boolean).length>1);
  if(complete&&details.length){
    mark("breadcrumb",details.every(page=>Array.from(page.doc!.querySelectorAll('script[type="application/ld+json"]')).some(node=>/"@type"\s*:\s*"BreadcrumbList"/.test(node.textContent||""))||!!page.doc!.querySelector('nav[aria-label="Breadcrumb"],nav[aria-label="breadcrumb"]')), "Breadcrumb markup in "+details.length+" sampled detail pages; visual usability not tested","warning");
  }
  if(root?.doc){
    const links=Array.from(root.doc.querySelectorAll("a[href]")).map(node=>node.getAttribute("href")||"");
    const found=links.some(href=>/\/(editorial-policy|corrections)(\/|$)/i.test(href));
    uncertain("editorial",found?"Editorial policy link found; adequacy requires review.":"Editorial policy and correction process require editorial review.");
  }
  if (root) mark("home", root.response.ok, "HTTP " + root.response.status, "critical");
  all("html", p => p.response.ok && !!p.doc, "Successful HTML responses", "critical");
  all("title", p => !!p.doc?.title.trim(), "Nonempty HTML title");
  all("description", p => !!p.doc && !!meta(p.doc, "description"), "Nonempty meta description");
  all("canonical", p => {
    if (!p.doc) return false;
    const links = canonical(p.doc);
    try { return links.length === 1 && new URL(links[0], p.url).href === p.url.href; } catch { return false; }
  }, "Exactly one self-referencing canonical", "warning");
  all("h1", p => !!p.doc?.querySelector("h1")?.textContent?.trim(), "H1 in returned HTML; not a visual check", "warning");
  all("lang", p => !!p.doc?.documentElement.lang, "HTML lang attribute");
  all("viewport", p => !!p.doc && /width\s*=\s*device-width/i.test(meta(p.doc, "viewport")), "Mobile viewport declaration");
  all("charset", p => !!p.doc?.querySelector("meta[charset]") || /charset=/i.test(p.response.headers.get("content-type") || ""), "Character encoding declaration");
  if (root?.doc) {
    mark("favicon", !!root.doc.querySelector('link[rel~="icon"]'), "Homepage icon declaration", "warning");
    mark("navigation", Array.from(root.doc.querySelectorAll("a[href]")).some(a => category.test(a.getAttribute("href") || "")), "Homepage category anchors");
  }
  all("sampleNoindex", p => !!p.doc && !/\b(noindex|none)\b/i.test([meta(p.doc, "robots"), meta(p.doc, "googlebot"), p.response.headers.get("x-robots-tag") || ""].join(" ")), "HTML and header robots directives", "critical");
  all("internal", p => !!p.doc && Array.from(p.doc.querySelectorAll("a[href]")).some(a => { try { return new URL(a.getAttribute("href") || "", p.url).origin === origin; } catch { return false; } }), "Same-origin anchors present", "warning");
  all("jsonld", p => !!p.doc && Array.from(p.doc.querySelectorAll('script[type="application/ld+json"]')).every(s => { try { JSON.parse(s.textContent || ""); return true; } catch { return false; } }), "Syntax of JSON-LD scripts; absence is checked separately");
  if (root?.doc) {
    const scripts = Array.from(root.doc.querySelectorAll('script[type="application/ld+json"]')).map(s => s.textContent || "").join(" ");
    mark("organization", /"@type"\s*:\s*"Organization"/.test(scripts), "Homepage Organization declaration");
    mark("website", /"@type"\s*:\s*"WebSite"/.test(scripts), "Homepage WebSite declaration");
  }
  mark("https", location.protocol === "https:", "Current origin " + origin, "warning");
  all("hsts", p => !!p.response.headers.get("strict-transport-security"), "Header in sampled responses", "warning");
  all("nosniff", p => p.response.headers.get("x-content-type-options")?.toLowerCase() === "nosniff", "Header in sampled responses", "warning");
  all("mixed", p => !!p.doc && !p.doc.querySelector('img[src^="http:"], script[src^="http:"], iframe[src^="http:"], link[rel="stylesheet"][href^="http:"]'), "Explicit insecure resource attributes in returned HTML", "warning");
  for (const id of ["about", "contact", "privacy", "disclaimer"]) {
    const page = pages.find(p => p.url.pathname === "/" + id);
    if (page) mark(id, page.response.ok && !!page.doc, "HTTP " + page.response.status);
  }
  for (const [id, read] of [["duplicateTitle", (d: Document) => d.title], ["duplicateDesc", (d: Document) => meta(d, "description")]] as const) {
    const values = html.map(p => normalize(read(p.doc!))).filter(Boolean);
    if (complete && html.length === sample.length && values.length === sample.length) mark(id, new Set(values).size === values.length, "Compared " + values.length + " sampled values", "warning");
    else uncertain(id, "Incomplete HTML or metadata sample.");
  }

  // Bounded public URL probes; never fetch external or private URLs from supplied markup.
  const publicLinks=(page:Page)=>Array.from(page.doc?.querySelectorAll("a[href]")??[]).flatMap(node=>{
    try{const url=new URL(node.getAttribute("href")||"",page.url);return url.origin===origin&&!url.username&&!url.password&&!isPrivate(url.pathname)&&!url.search&&category.test(url.pathname)?[url.pathname]:[];}catch{return [];}
  });
  const sampleDetail=details[0];
  if(sampleDetail){
    try{
      const url=new URL(sampleDetail.url);url.searchParams.set("utm_source","website-audit");
      const response=await request(url,signal);
      const doc=parser.parseFromString(await response.text(),"text/html");
      const tags=canonical(doc);
      mark("parameters",response.ok&&tags.length===1&&new URL(tags[0],url).href===sampleDetail.url.href,"One sampled tracking-parameter URL; canonical should omit tracking query.","warning");
    }catch{uncertain("parameters","Tracking-query probe could not be completed.");}
    try{
      const url=new URL(sampleDetail.url);url.pathname=url.pathname.replace(/\/$/,"")+"/";
      const response=await fetch(url,{credentials:"omit",cache:"no-store",redirect:"manual",signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
      if(response.type==="opaqueredirect")uncertain("trailing","Slash variant redirects; browser hides destination and status. Server redirect verification required.");
      else if(response.ok){const doc=parser.parseFromString(await response.text(),"text/html");const tags=canonical(doc);mark("trailing",tags.length===1&&new URL(tags[0],url).href===sampleDetail.url.href,"One slash variant returned HTML; compared canonical with sampled detail.","warning");}
      else uncertain("trailing","Slash variant returned HTTP "+response.status+"; redirect policy needs verification.");
    }catch{uncertain("trailing","Slash variant probe unavailable.");}
  }
  const listings=html.filter(page=>category.test(page.url.pathname)&&page.url.pathname.split("/").filter(Boolean).length===1);
  const candidates=[...new Set(listings.flatMap(publicLinks))].filter(path=>!pages.some(page=>page.url.pathname===path)).slice(0,6);
  const linkResults: string[]=[];
  let linkUnknown=0;
  for(const path of candidates){
    if(signal.aborted)break;
    try{const response=await request(new URL(path,origin),signal);if(!response.ok)linkResults.push(path+" (HTTP "+response.status+")");}
    catch{linkUnknown++;}
  }
  if(linkResults.length)mark("broken",false,"Sampled same-origin broken links: "+linkResults.join(", ")+"; external links not tested.","warning");
  else uncertain("broken",candidates.length+" additional same-origin links sampled; "+linkUnknown+" unavailable. No complete internal/external link crawl.");
  if(listings.length){
    const linked=new Set(listings.flatMap(publicLinks));
    const found=details.filter(page=>linked.has(page.url.pathname)).length;
    uncertain("orphan",found+" of "+details.length+" sampled details linked from sampled category pages; complete graph required.");
    uncertain("depth","Sampled category links checked; sitewide shortest-path graph still required.");
    const pagination=listings.filter(page=>Array.from(page.doc!.querySelectorAll("a[href]")).some(node=>{try{const u=new URL(node.getAttribute("href")||"",page.url);return u.origin===origin&&u.pathname===page.url.pathname&&u.searchParams.has("page");}catch{return false;}})).length;
    uncertain("pagination",pagination+" of "+listings.length+" sampled category pages expose query-based pagination links; full traversal and eligibility still required.");
  }
  function schemaNodes(doc:Document):Record<string,unknown>[]{
    const nodes:Record<string,unknown>[]=[];
    function walk(value:unknown){if(Array.isArray(value)){value.forEach(walk);return;}if(!value||typeof value!=="object")return;const node=value as Record<string,unknown>;if(node["@type"])nodes.push(node);Object.values(node).forEach(walk);}
    for(const script of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))){try{walk(JSON.parse(script.textContent||""));}catch{/* syntax separately checked */}}
    return nodes;
  }
  const types=(node:Record<string,unknown>)=>Array.isArray(node["@type"])?node["@type"]:[node["@type"]];
  const schemaEvidence=(id:string,samples:Page[],wanted:string[],required:string[])=>{
    if(!samples.length){uncertain(id,"No eligible detail sample; eligibility and schema parity not verified.");return;}
    let present=0,completeFields=0;
    for(const page of samples){const nodes=schemaNodes(page.doc!).filter(node=>types(node).some(type=>wanted.includes(String(type))));if(nodes.length)present++;if(nodes.some(node=>required.every(key=>node[key]!==undefined&&node[key]!==null&&node[key]!=="")))completeFields++;}
    uncertain(id,present+" of "+samples.length+" sampled pages contain "+wanted.join("/")+"; "+completeFields+" include selected fields. Eligibility, factual accuracy and rich-result parity require further validation.");
  };
  schemaEvidence("article",details.filter(page=>/^\/(guides|schemes|exams|results|admit-cards)\//.test(page.url.pathname)),["Article","NewsArticle","BlogPosting"],["headline","author","datePublished"]);
  schemaEvidence("job",details.filter(page=>page.url.pathname.startsWith("/jobs/")),["JobPosting"],["title","description","datePosted","hiringOrganization","jobLocation"]);
  schemaEvidence("video",details.filter(page=>page.url.pathname.startsWith("/videos/")),["VideoObject"],["name","description","thumbnailUrl","uploadDate"]);
  if(details.length){
    const authors=details.filter(page=>schemaNodes(page.doc!).some(node=>!!node.author)||!!page.doc!.querySelector('[rel="author"],[itemprop="author"]')).length;
    uncertain("author",authors+" of "+details.length+" sampled details expose author metadata or attribution markup; visible identity and editorial verification still needed.");
  }
  if(root?.doc){
    const bytes=root.htmlBytes;
    uncertain("payload","Homepage decoded HTML: "+Math.round(bytes/1024)+" KiB (520 KiB release budget). RSC transfer and production-build measurements still required.");
    const assets=root.doc.querySelectorAll('script[src],link[rel="stylesheet"][href]').length;
    uncertain("assets",assets+" homepage script/stylesheet references; actual transfer, execution and CSS costs not measured.");
    const images=html.flatMap(page=>Array.from(page.doc!.querySelectorAll("img")));
    const sized=images.filter(img=>img.hasAttribute("width")&&img.hasAttribute("height")).length;
    uncertain("images",sized+" of "+images.length+" sampled image elements declare dimensions; encoding, rendered sizing and transfer optimization remain unverified.");
    const timing=pages.map(page=>page.headerMs).sort((x,y)=>x-y);
    if(timing.length)uncertain("ttfb","Sampled browser request-to-response-header median "+Math.round(timing[Math.floor(timing.length/2)])+" ms; includes network overhead, not repeated server or field timing.");
  }
  if(signal.aborted)throw new DOMException("Audit cancelled","AbortError");
  const rows = groups.flatMap(group => group.rules.map(rule => ({ ...rule, group: group.label, weight: group.weight / group.rules.length, ...(evidence.get(rule.id) || { status: "not verified" as const, detail: pendingEvidence[rule.id] || "No dedicated verification evidence collected." }) })));
  const applicable = rows.filter(row => row.status !== "not applicable");
  const verified = applicable.filter(row => row.status !== "not verified");
  const possible = verified.reduce((sum, row) => sum + row.weight, 0);
  const earned = verified.filter(row => row.status === "passed").reduce((sum, row) => sum + row.weight, 0);
  const total = applicable.reduce((sum, row) => sum + row.weight, 0);
  return { mode, planned:sample.length, rows, score: possible ? Math.round(100 * earned / possible) : null, coverage: total ? Math.round(100 * possible / total) : 0, sampled: pages.length, sitemapCount, checkedAt: new Date().toISOString(), origin };
}

// Saved Google reports are independent evidence and must match the audited origin.
export function applyExternalEvidence(report:AuditReport,external:import("./ExternalSeoMetrics").WebsiteExternalEvidence):AuditReport{
  const rows=report.rows.map(row=>({...row}));
  const crux=external.crux;
  if(crux?.available&&crux.origin!==report.origin){
    for(const row of rows.filter(item=>["lcp","inp","cls","ttfb"].includes(item.id)))row.detail+=" Saved CrUX origin "+crux.origin+" differs from audited "+report.origin+"; not used for this score.";
  }
  if(crux?.available&&crux.origin===report.origin&&crux.retrieved_at){
    for(const [id,key,limit,unit] of [["lcp","lcp_ms",2500," ms"],["inp","inp_ms",200," ms"],["cls","cls",0.1,""],["ttfb","ttfb_ms",800," ms"]] as const){
      const value=crux.metrics?.[key],row=rows.find(item=>item.id===id);
      if(row&&(value===null||value===undefined))row.detail="Matching CrUX report does not contain "+key+"; no eligible measurement returned.";
      if(row&&typeof value==="number"&&Number.isFinite(value)&&value>=0){row.status=value<=limit?"passed":"warning";row.detail="Mobile CrUX p75: "+value+unit+"; threshold "+limit+unit+". Retrieved "+crux.retrieved_at+". Field origin measurement, not local lab timing.";}
    }
  }
  const coverage=external.coverage, row=rows.find(item=>item.id==="googleIndex");
  if(row&&coverage){const host=new URL(report.origin).hostname;const domain=coverage.property.startsWith("sc-domain:")?coverage.property.slice(10):"";if((domain&&(host===domain||host.endsWith("."+domain)))||coverage.property===report.origin+"/"){row.detail="Search Console snapshot "+coverage.report_date+": "+coverage.indexed+" indexed, "+coverage.not_indexed+" not indexed. All known pages totals do not prove eligible URL coverage; rule remains unverified.";}}
  const applicable=rows.filter(row=>row.status!=="not applicable"),verified=applicable.filter(row=>row.status!=="not verified");
  const possible=verified.reduce((sum,row)=>sum+row.weight,0),earned=verified.filter(row=>row.status==="passed").reduce((sum,row)=>sum+row.weight,0),total=applicable.reduce((sum,row)=>sum+row.weight,0);
  return {...report,rows,score:possible?Math.round(100*earned/possible):null,coverage:total?Math.round(100*possible/total):0};
}
