/* File Location: shivanyams/src/components/tools/utilities.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: e2f311928be9838bd9ee99d81ca31f2c940bc335
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age, image, QR and PDF tool registry, compatibility re-export of dedicated calendar calculation and shared Quick Use eligibility and eight-item most-viewed sidebar selection with localized count labels; admin/public tool validation. Structured multilingual instruction reader and public localization; legacy text remains separate. UI/CSS: 0; runtime checks pending. Document Generator registration; runtime verification pending.
 */
export const titles = {
  age: ["Age Calculator", "वय कॅल्क्युलेटर", "आयु कैलकुलेटर"],
  "passport-photo": ["Passport Size Photo Maker", "पासपोर्ट आकाराचा फोटो तयार करा", "पासपोर्ट साइज फोटो बनाएं"],
  signature: ["Signature Resizer", "स्वाक्षरी रिसाइझर", "हस्ताक्षर रिसाइज़र"],
  "image-compressor": ["Image Compressor","प्रतिमा कंप्रेसर","इमेज कंप्रेसर"],
  "image-converter": ["Image Converter","प्रतिमा कन्व्हर्टर","इमेज कन्व्हर्टर"],
  "image-resizer": ["Image Resizer","प्रतिमा रिसाइझर","इमेज रिसाइज़र"],
  "passport-sheet": ["Passport Photo Sheet Maker","पासपोर्ट फोटो शीट मेकर","पासपोर्ट फोटो शीट मेकर"],
  "background-remover": ["Image Background Remover","प्रतिमेची पार्श्वभूमी काढा","इमेज का बैकग्राउंड हटाएँ"],
  "document-scanner": ["Document Scanner","दस्तऐवज स्कॅनर","दस्तावेज़ स्कैनर"],
  "image-to-pdf": ["Image to PDF", "प्रतिमा ते PDF", "इमेज से PDF"],
  "qr-code": ["QR Code Generator", "QR कोड जनरेटर", "QR कोड जनरेटर"],
  "pdf-compressor": ["PDF Compressor","PDF कंप्रेसर","PDF कंप्रेसर"],
  "pdf-resizer": ["PDF Resizer","PDF रिसाइझर","PDF रिसाइज़र"],
  "pdf-unlock": ["Unlock PDF","PDF अनलॉक करा","PDF अनलॉक करें"],
  "pdf-protect": ["Protect PDF","PDF सुरक्षित करा","PDF सुरक्षित करें"],
  "pdf-merge": ["Merge PDF","PDF एकत्र करा","PDF मर्ज करें"],
  "pdf-split": ["Split PDF","PDF विभाजित करा","PDF विभाजित करें"],
  "pdf-rotate": ["Rotate PDF","PDF फिरवा","PDF घुमाएँ"],
  "pdf-remove-pages": ["Remove PDF Pages","PDF पाने काढा","PDF पेज हटाएँ"],
  "pdf-organizer": ["PDF Page Organizer","PDF पानांची मांडणी","PDF पेज व्यवस्थित करें"],
  "document-generator": ["Document Generator","दस्तऐवज जनरेटर","दस्तावेज़ जनरेटर"],
} as const;

export type Utility = keyof typeof titles;
export const isUtility = (key: string): key is Utility => Object.hasOwn(titles, key);
export const toolTypes: Record<Utility, string> = { age: "calculator", "passport-photo": "generator", signature: "generator", "image-compressor": "converter", "image-converter": "converter", "image-resizer": "converter", "passport-sheet": "generator", "background-remover": "converter", "document-scanner": "converter", "image-to-pdf": "converter", "qr-code": "generator", "pdf-compressor": "converter", "pdf-resizer": "converter", "pdf-unlock": "converter", "pdf-protect": "converter", "pdf-merge": "converter", "pdf-split": "converter", "pdf-rotate": "converter", "pdf-remove-pages": "converter", "pdf-organizer": "converter", "document-generator": "generator" };

type ToolMetadata = {
  tool_key?: string | null;
  is_interactive?: boolean;
  configuration?: Record<string, unknown> | null;
};

export function getInteractiveUtility(details?: ToolMetadata | null): Utility | null {
  const key = details?.tool_key;
  return details?.is_interactive === true && typeof key === "string" && isUtility(key) ? key : null;
}

export function getQuickUtility(details?: ToolMetadata | null): Utility | null {
  return details?.configuration?.display_mode === "both" ? getInteractiveUtility(details) : null;
}

export type ToolInstructionLanguage = "en" | "mr" | "hi";
type InstructionText = Record<ToolInstructionLanguage, string>;
export type ToolInstructions = {
  steps: { title: InstructionText; description: InstructionText }[];
  guidelines: InstructionText[];
  note: InstructionText;
};

export const emptyInstructionText = (): InstructionText => ({ en: "", mr: "", hi: "" });

function instructionObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function instructionText(value: unknown): InstructionText {
  const source = instructionObject(value);
  const text = (key: ToolInstructionLanguage) => typeof source[key] === "string" ? source[key] as string : "";
  return { en: text("en"), mr: text("mr"), hi: text("hi") };
}

export function readToolInstructions(configuration: unknown): ToolInstructions {
  const source = instructionObject(instructionObject(configuration).instructions);
  return {
    steps: Array.isArray(source.steps) ? source.steps.map((entry) => {
      const row = instructionObject(entry);
      return { title: instructionText(row.title), description: instructionText(row.description) };
    }) : [],
    guidelines: Array.isArray(source.guidelines) ? source.guidelines.map(instructionText) : [],
    note: instructionText(source.note),
  };
}

export function localizeToolInstructions(configuration: unknown, language: string) {
  const source = readToolInstructions(configuration);
  const order: ToolInstructionLanguage[] = language === "mr" ? ["mr", "en", "hi"] : language === "hi" ? ["hi", "en", "mr"] : ["en", "mr", "hi"];
  const localize = (value: InstructionText) => order.map((key) => value[key].trim()).find(Boolean) || "";
  return {
    steps: source.steps.map((step) => ({ title: localize(step.title), description: localize(step.description) })).filter((step) => step.title || step.description),
    guidelines: source.guidelines.map(localize).filter(Boolean),
    note: localize(source.note),
  };
}

const SIDEBAR_TOOLS_LIMIT = 8;

export function getSidebarTools<T extends { views_count?: number; date: string }>(items: readonly T[]): T[] {
  const views = (item: T) => Math.max(0, Number(item.views_count) || 0);
  return [...items].sort((a, b) => views(b) - views(a) || (b.date || "").localeCompare(a.date || "")).slice(0, SIDEBAR_TOOLS_LIMIT);
}

export function getSidebarToolCountLabel(count: number, language: string): string {
  const singular = count === 1;
  const label = language === "mr" || language === "hi" ? (singular ? "टूल" : "टूल्स") : (singular ? "Tool" : "Tools");
  return count + " " + label;
}

export { calendarAge } from "./calculators/age/calculateAge";
