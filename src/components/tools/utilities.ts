/* File Location: shivanyams/src/components/tools/utilities.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 416268d73b58e4605be06c2ba7f2176f1dcf3c8f
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Age-only registry, calendar calculation and shared Quick Use eligibility; admin/public tool validation. Structured multilingual instruction reader and public localization; legacy text remains separate. UI/CSS: 0; runtime checks pending.
 */
export const titles = {
  age: ["Age Calculator", "वय कॅल्क्युलेटर", "आयु कैलकुलेटर"],
} as const;

export type Utility = keyof typeof titles;
export const isUtility = (key: string): key is Utility => Object.hasOwn(titles, key);
export const toolTypes: Record<Utility, string> = { age: "calculator" };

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

export function calendarAge(birth: string, asOf: string) {
  if (!birth || !asOf || birth > asOf) throw new Error("dates");
  const start = new Date(birth + "T00:00:00Z"),
    end = new Date(asOf + "T00:00:00Z");
  if (!Number.isFinite(start.getTime() + end.getTime()))
    throw new Error("dates");
  let months =
    (end.getUTCFullYear() - start.getUTCFullYear()) * 12 +
    end.getUTCMonth() -
    start.getUTCMonth();
  function anniversary(offset: number) {
    const date = new Date(start);
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth() + offset + 1, 0);
    date.setUTCDate(Math.min(start.getUTCDate(), date.getUTCDate()));
    return date;
  }
  if (anniversary(months) > end) months--;
  return [
    Math.floor(months / 12),
    months % 12,
    (end.getTime() - anniversary(months).getTime()) / 86400000,
  ];
}
