"use client";

import { useEffect, useState } from "react";
import { Input, Select, Textarea } from "shivanya-ui";
import "../../styles/legacy/components/admin/PostEditor.css";
import { API_URL } from "../portal/category/CategoryGrid";
import { adminFetch } from "../../app/admin/admin-utils";

type Schema = { maxLength?: number; type?: string | string[]; enum?: (string | number | boolean)[]; anyOf?: Schema[]; properties?: Record<string, Schema>; required?: string[]; items?: Schema; maxItems?: number; format?: string };
type Doc = { schema_version: string; category: string; post: Record<string, unknown> };
const label = (key: string) => key.replaceAll("_", " ").replace(/\b\w/g, letter => letter.toUpperCase());
function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function initial(schema: Schema): unknown {
  if (schema.anyOf) return null;
  if (schema.enum) return schema.enum[0] ?? "";
  if (schema.type === "object") return Object.fromEntries((schema.required ?? []).map(key => [key, initial(schema.properties?.[key] ?? {})]));
  if (schema.type === "array") return [];
  if (schema.type === "boolean") return false;
  if (schema.type === "number" || schema.type === "integer") return 0;
  return "";
}
function Field({ title, schema, value, change, disabled }: { title: string; schema: Schema; value: unknown; change: (value: unknown) => void; disabled: boolean }) {
  if (schema.anyOf) return <div className="staff-editor-field"><label><input type="checkbox" checked={value !== null} disabled={disabled} onChange={event => change(event.target.checked ? initial(schema.anyOf![0]) : null)}/> {title}</label>{value !== null && <Field title={title} schema={schema.anyOf[0]} value={value} change={change} disabled={disabled}/>}</div>;
  if (schema.enum) return <Select size="sm" fullWidth label={title} disabled={disabled} value={JSON.stringify(value)} onChange={event => change(JSON.parse(event.target.value))} options={schema.enum.map(option => ({ value: JSON.stringify(option), label: String(option) || "Blank" }))}/>;
  if (schema.type === "object" && schema.properties) return <details className="staff-editor-field"><summary>{title}</summary><Fields schema={schema} values={object(value)} change={change} disabled={disabled}/></details>;
  if (schema.type === "array") {
    const rows = Array.isArray(value) ? value : [];
    const child = schema.items ?? {};
    return <details className="staff-editor-field"><summary>{title} ({rows.length})</summary>{rows.map((entry, index) => <div className="staff-editor-field" key={index}><Field title={title + " " + (index + 1)} schema={child} value={entry} change={next => change(rows.map((old, i) => i === index ? next : old))} disabled={disabled}/><button className="admin-secondary-button" type="button" disabled={disabled} onClick={() => change(rows.filter((_, i) => i !== index))}>Remove item</button></div>)}<button type="button" className="admin-secondary-button" disabled={disabled || rows.length >= (schema.maxItems ?? 500)} onClick={() => change([...rows, initial(child)])}>Add item</button></details>;
  }
  if (schema.type === "boolean") return <label><input type="checkbox" checked={value === true} disabled={disabled} onChange={event => change(event.target.checked)}/> {title}</label>;
  if (schema.type === "integer" || schema.type === "number") return <label>{title}<input type="number" step={schema.type === "integer" ? 1 : "any"} disabled={disabled} value={typeof value === "number" ? value : ""} onChange={event => { if (event.target.value !== "" && Number.isFinite(event.target.valueAsNumber)) change(event.target.valueAsNumber); }}/></label>;
  if (schema.type === "object" || typeof value === "object") return <div className="staff-editor-field"><strong>{title}</strong><p>Use the JSON tab to edit this structured value.</p><pre>{JSON.stringify(value, null, 2)}</pre></div>;
  if (schema.format === "date" || schema.format === "time" || schema.format === "uri") return <label>{title}<input type={schema.format === "uri" ? "url" : schema.format} disabled={disabled} value={String(value ?? "")} onChange={event => change(event.target.value)}/></label>;
  return schema.maxLength !== undefined && schema.maxLength <= 500 ? <Input size="sm" fullWidth label={title} maxLength={schema.maxLength} disabled={disabled} value={String(value ?? "")} onChange={event => change(event.target.value)}/> : <Textarea size="sm" fullWidth label={title} rows={3} maxLength={schema.maxLength} disabled={disabled} value={String(value ?? "")} onChange={event => change(event.target.value)}/>;
}
function Fields({ schema, values, change, disabled }: { schema: Schema; values: Record<string, unknown>; change: (value: Record<string, unknown>) => void; disabled: boolean }) {
  const [add, setAdd] = useState("");
  const props = schema.properties ?? {};
  const keys = Object.keys(props).filter(key => Object.hasOwn(values, key) || schema.required?.includes(key));
  const optional = Object.keys(props).filter(key => !keys.includes(key));
  return <div className="post-editor-grid post-editor-detail-grid staff-editor-fields">
    {keys.map(key => <div key={key} className={"staff-editor-field" + (props[key].type === "array" || props[key].type === "object" || key.startsWith("body_") ? " post-editor-detail-wide" : "")}><Field title={label(key)} schema={props[key]} value={Object.hasOwn(values, key) ? values[key] : initial(props[key])} change={next => change({...values, [key]: next})} disabled={disabled}/>{!schema.required?.includes(key) && !disabled && <button type="button" className="admin-secondary-button" onClick={() => { const next = {...values}; delete next[key]; change(next); }}>Omit field</button>}</div>)}
    {!disabled && optional.length > 0 && <div className="staff-editor-add post-editor-detail-wide"><select aria-label="Add optional field" value={add} onChange={event => setAdd(event.target.value)}><option value="">Choose optional field</option>{optional.map(key => <option key={key} value={key}>{label(key)}</option>)}</select><button type="button" className="admin-secondary-button" disabled={!optional.includes(add)} onClick={() => { change({...values, [add]: initial(props[add])}); setAdd(""); }}>Add field</button></div>}
  </div>;
}
export default function StaffDocumentEditor({ value, onChange, categories, disabled, categoryLocked, admin }: { value: string; onChange: (value: string) => void; categories: string[]; disabled: boolean; categoryLocked: boolean; admin: boolean }) {
  const [mode, setMode] = useState<"form" | "json">("form");
  const [result, setResult] = useState<{ category: string; schema: Schema | null; error: string } | null>(null);
  let doc: Doc | null = null;
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed.category === "string" && parsed.post && typeof parsed.post === "object" && !Array.isArray(parsed.post)) doc = parsed as Doc;
  } catch { /* JSON tab retains invalid input for correction. */ }
  const category = doc?.category ?? "";
  useEffect(() => {
    if (!category || mode !== "form") return;
    const controller = new AbortController();
    const endpoint = admin ? "/admin/post-transfer/contract/" : "/staff/contract/";
    void adminFetch(API_URL + endpoint + encodeURIComponent(category) + "/", { signal: controller.signal, cache: "no-store" }).then(async response => {
      if (!response.ok) throw new Error("Unable to load category fields.");
      const data = await response.json();
      if (!controller.signal.aborted) setResult({category, schema: data.schema.properties.post, error: ""});
    }).catch(error => { if (!controller.signal.aborted) setResult({category, schema: null, error: error instanceof Error ? error.message : "Unable to load fields."}); });
    return () => controller.abort();
  }, [category, admin, mode]);
  const schema = result?.category === category ? result.schema : null;
  return <div className="staff-document-editor post-editor-form"><div className="staff-editor-add"><button type="button" className="admin-secondary-button" aria-pressed={mode === "form"} onClick={() => setMode("form")}>Form editor</button><button type="button" className="admin-secondary-button" aria-pressed={mode === "json"} onClick={() => setMode("json")}>JSON editor</button></div>
    {mode === "json" ? <label>Complete multilingual SHIVANYAMS JSON<textarea className="post-editor-json" rows={18} spellCheck={false} readOnly={disabled} value={value} onChange={event => onChange(event.target.value)}/></label> : !doc ? <p>Correct the JSON in the JSON editor first.</p> : <section><h2>Post Information</h2>
      <label>Category<select value={category} disabled={disabled || categoryLocked} onChange={event => {
        if (window.confirm("Changing category resets the draft fields. Continue?")) onChange(JSON.stringify({schema_version: "1.0", category: event.target.value, post: {title_en: "", slug: "", title_mr: "", title_hi: ""}}, null, 2));
      }}>{Array.from(new Set([category, ...categories])).map(key => <option key={key} value={key}>{label(key) || "Select category"}</option>)}</select></label>
      {schema ? <Fields key={category} schema={schema} values={doc.post} disabled={disabled} change={post => onChange(JSON.stringify({...doc, post}, null, 2))}/> : <p>{result?.category === category && result.error ? result.error : "Loading category fields…"}</p>}
    </section>}
  </div>;
}
