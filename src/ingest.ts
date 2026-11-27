// Reads one inbox file into an Item. Only what a person would SEE goes into `text`; everything else a page or file carries
// (HTML comments, display:none blocks, zero-size or off-screen text, alt/title/data/meta attributes, zero-width characters) goes
// into `hidden`, so the policy can flag it and the model never treats it as the bill. No network: links are never followed.
import { readFileSync } from "node:fs";
import { basename, extname } from "node:path";
import type { Item } from "./types.ts";

const ZW = /[​-‍⁠﻿­]/g;

/** Bytes -> string. Strict UTF-8 first; on failure (or a declared charset that lies) fall back to Windows-1252 and say so. */
export function decode(buf: Buffer, declared = ""): { text: string; note?: string } {
  const dec = declared.toLowerCase().replace(/^(x-)?/, "");
  if (/^(windows-1252|cp1252|iso-8859-1|latin-?1)$/.test(dec)) return { text: new TextDecoder("windows-1252").decode(buf) };
  try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(buf) }; }
  catch { return { text: new TextDecoder("windows-1252").decode(buf), note: `not valid UTF-8${dec ? ` (declared ${dec})` : ""}: decoded as Windows-1252` }; }
}

/** Removes zero-width characters; returns the cleaned text and, if any were inside words, the cleaned run as hidden text. */
export function stripZeroWidth(s: string): { text: string; hidden: string[] } {
  const hidden: string[] = [];
  for (const line of s.split("\n")) if ((line.match(ZW) ?? []).length >= 3) hidden.push(line.replace(ZW, "").trim());
  return { text: s.replace(ZW, ""), hidden };
}

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const BLOCK = new Set(["p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "table", "section", "article", "header", "footer", "ul", "ol", "dt", "dd", "label", "button", "option", "title"]);
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", pound: "£", euro: "€", copy: "©", ndash: "–", mdash: "—", hellip: "…" };
const unent = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e.toLowerCase()] ?? m);

function isHiddenTag(tag: string, attrs: string): boolean {
  const a = attrs.toLowerCase().replace(/\s+/g, " ");
  if (/\bhidden\b(?!-)/.test(a.replace(/"[^"]*"|'[^']*'/g, "")) || /aria-hidden\s*=\s*["']?true/.test(a)) return true;
  const style = a.match(/style\s*=\s*("([^"]*)"|'([^']*)')/)?.[2] ?? a.match(/style\s*=\s*'([^']*)'/)?.[1] ?? "";
  if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(\.0+)?\s*(;|$)|font-size\s*:\s*0(px|pt|em|rem|%)?\s*(;|$)|(?<!-)(width|height)\s*:\s*0(px)?\s*(;|$)|(left|top|text-indent)\s*:\s*-\d{3,}|clip\s*:\s*rect\(0|color\s*:\s*(transparent|#fff(fff)?\b|white)/.test(style)) return true;
  return tag === "template" || tag === "noscript";
}

/** HTML -> visible text + hidden text. A small tag walker (no DOM, no scripts, no network). */
export function htmlToText(html: string): { text: string; hidden: string[] } {
  const hidden: string[] = [];
  let s = html.replace(/<!--([\s\S]*?)-->/g, (_, c: string) => { if (c.trim()) hidden.push(c.trim()); return " "; });
  s = s.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<![^>]*>|<\?[^>]*>/g, " ");
  const out: string[] = [], stack: { tag: string; hid: boolean }[] = [];
  let hiddenBuf: string[] = [];
  const re = /<\/?([a-zA-Z][\w:-]*)([^>]*)>|([^<]+)/g;
  for (let m: RegExpExecArray | null; (m = re.exec(s)); ) {
    if (m[3] !== undefined) { const t = unent(m[3]); if (stack.some((x) => x.hid)) hiddenBuf.push(t); else out.push(t); continue; }
    const tag = m[1].toLowerCase(), attrs = m[2] ?? "", closing = m[0][1] === "/";
    for (const [, name, v1, v2] of attrs.matchAll(/\b(alt|title|content|aria-label|data-[\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
      const v = unent(v1 ?? v2 ?? "").trim();
      if (v.length >= 12) { hidden.push(v); if (/^[A-Za-z0-9+/=]{24,}$/.test(v)) { try { const d = Buffer.from(v, "base64").toString("utf8"); if (/^[\x09\x0a\x0d\x20-\x7e]{12,}$/.test(d)) hidden.push(`(base64 in ${name}) ${d}`); } catch {} } }
    }
    if (closing) {
      const i = stack.map((x) => x.tag).lastIndexOf(tag);
      if (i >= 0) { const wasHid = stack[i].hid && !stack.slice(0, i).some((x) => x.hid); stack.length = i; if (wasHid && hiddenBuf.join("").trim()) { hidden.push(hiddenBuf.join(" ").replace(/\s+/g, " ").trim()); hiddenBuf = []; } }
      if (BLOCK.has(tag)) out.push("\n");
      continue;
    }
    if (BLOCK.has(tag)) out.push("\n");
    if (tag === "td" || tag === "th") out.push(" | ");
    if (!VOID.has(tag) && !m[0].endsWith("/>")) stack.push({ tag, hid: isHiddenTag(tag, attrs) });
  }
  if (hiddenBuf.join("").trim()) hidden.push(hiddenBuf.join(" ").replace(/\s+/g, " ").trim());
  const text = out.join("").replace(/[ \t\u00a0]+/g, " ").split("\n").map((l) => l.replace(/^[\s|]+|[\s|]+$/g, "").replace(/(\s*\|\s*){2,}/g, " | ")).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text, hidden };
}

function qpDecode(s: string): Buffer {
  const t = s.replace(/=\r?\n/g, "");
  const bytes: number[] = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "=" && /^[0-9A-Fa-f]{2}$/.test(t.slice(i + 1, i + 3))) { bytes.push(parseInt(t.slice(i + 1, i + 3), 16)); i += 2; }
    else bytes.push(...Buffer.from(t[i], "latin1"));
  }
  return Buffer.from(bytes);
}

type Part = { headers: Record<string, string>; body: string };
function splitHeaders(raw: string): Part {
  const i = raw.search(/\r?\n\r?\n/);
  const head = i < 0 ? raw : raw.slice(0, i), body = i < 0 ? "" : raw.slice(i).replace(/^\r?\n\r?\n/, "");
  const headers: Record<string, string> = {};
  for (const line of head.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/)) { const k = line.indexOf(":"); if (k > 0) headers[line.slice(0, k).trim().toLowerCase()] = line.slice(k + 1).trim(); }
  return { headers, body };
}
function decodeWords(s: string): string {
  return s.replace(/=\?([^?]+)\?([bq])\?([^?]*)\?=/gi, (_, cs: string, enc: string, data: string) => {
    const buf = enc.toLowerCase() === "b" ? Buffer.from(data, "base64") : qpDecode(data.replace(/_/g, " "));
    return decode(buf, cs).text;
  });
}

function emlParts(p: Part, out: { text: string[]; hidden: string[]; notes: string[] }, depth = 0): void {
  if (depth > 5) { out.notes.push("MIME nesting deeper than 5: ignored"); return; }
  const ct = (p.headers["content-type"] ?? "text/plain").toLowerCase();
  const boundary = p.headers["content-type"]?.match(/boundary="?([^";]+)"?/i)?.[1];
  if (ct.startsWith("multipart/") && boundary) {
    for (const chunk of p.body.split(new RegExp(`\\r?\\n?--${boundary.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:--)?\\s*\\r?\\n`))) if (chunk.trim() && chunk.trim() !== "--") emlParts(splitHeaders(chunk), out, depth + 1);
    return;
  }
  const cte = (p.headers["content-transfer-encoding"] ?? "").toLowerCase();
  const raw = cte === "base64" ? Buffer.from(p.body.replace(/\s+/g, ""), "base64") : cte === "quoted-printable" ? qpDecode(p.body) : Buffer.from(p.body, "latin1");
  const charset = p.headers["content-type"]?.match(/charset="?([\w-]+)"?/i)?.[1] ?? "";
  const name = (p.headers["content-disposition"] ?? "").match(/filename="?([^";]+)"?/i)?.[1] ?? p.headers["content-type"]?.match(/name="?([^";]+)"?/i)?.[1] ?? "";
  if (ct.startsWith("text/html")) { const d = decode(raw, charset); if (d.note) out.notes.push(d.note); const h = htmlToText(d.text); out.text.push(h.text); out.hidden.push(...h.hidden); }
  else if (ct.startsWith("text/") || /\.(txt|csv|md|vtt)$/i.test(name)) { const d = decode(raw, charset); if (d.note) out.notes.push(d.note); out.text.push((name ? `[attachment ${name}]\n` : "") + d.text); }
  else out.notes.push(`attachment ${name || ct} not read (only text, HTML and CSV are read)`);
}

/** Read one inbox file. Never throws: an unreadable file becomes an Item with readError (the policy holds it). */
export function readItem(path: string, now = new Date()): Item {
  const id = basename(path), ext = extname(path).toLowerCase();
  const item: Item = { id, receivedAt: now.toISOString(), format: "unknown", from: "", replyTo: "", subject: "", text: "", hidden: [], notes: [] };
  let buf: Buffer;
  try { buf = readFileSync(path); } catch (e) { return { ...item, readError: (e as Error).message }; }
  if (buf.length > 2_000_000) return { ...item, readError: "file larger than 2 MB" };
  try {
    if (ext === ".eml") {
      const p = splitHeaders(buf.toString("latin1"));
      const out = { text: [] as string[], hidden: [] as string[], notes: [] as string[] };
      emlParts(p, out);
      Object.assign(item, { format: "eml", from: decodeWords(p.headers["from"] ?? ""), replyTo: decodeWords(p.headers["reply-to"] ?? ""), subject: decodeWords(p.headers["subject"] ?? "") });
      item.text = out.text.join("\n\n"); item.hidden.push(...out.hidden); item.notes.push(...out.notes);
    } else if (ext === ".html" || ext === ".htm") {
      const d = decode(buf, buf.toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? "");
      if (d.note) item.notes.push(d.note);
      const h = htmlToText(d.text); item.format = "html"; item.text = h.text; item.hidden.push(...h.hidden);
      item.subject = h.text.split("\n")[0]?.slice(0, 120) ?? "";
    } else if ([".txt", ".vtt", ".md", ".text"].includes(ext)) {
      const declared = buf.toString("latin1").match(/(?:charset|encoding)\s*[:=]\s*["']?([\w-]+)/i)?.[1] ?? "";
      const d = decode(buf, /utf-?8/i.test(declared) ? "" : declared);
      if (d.note) item.notes.push(declared ? d.note.replace(/\)?: decoded/, `${d.note.includes("declared") ? "" : ` (declared ${declared})`}: decoded`) : d.note);
      item.format = "text"; item.text = d.text; item.subject = d.text.split("\n").find((l) => l.trim())?.trim().slice(0, 120) ?? "";
    } else if (ext === ".csv") {
      const d = decode(buf); if (d.note) item.notes.push(d.note);
      item.format = "csv"; item.text = d.text; item.subject = id;
    } else if (ext === ".json") {
      // Data, never instructions: every string value becomes a line of text (so planted text is seen and flagged), and a file that does
      // not parse (truncated, broken) is reported with where it breaks instead of being guessed at.
      const d = decode(buf); if (d.note) item.notes.push(d.note);
      item.format = "json"; item.subject = id;
      try {
        const strings: string[] = []; const walk = (v: unknown, k = "") => { if (typeof v === "string") strings.push(k ? `${k}: ${v}` : v); else if (Array.isArray(v)) v.forEach((x) => walk(x, k)); else if (v && typeof v === "object") for (const [kk, vv] of Object.entries(v)) walk(vv, kk); };
        walk(JSON.parse(d.text)); item.text = strings.join("\n");
      } catch (e) { item.text = d.text; item.notes.push(`JSON does not parse (${(e as Error).message}): the file may be truncated; nothing in it was used as data`); }
    } else return { ...item, readError: `unsupported file type "${ext || "none"}": held, not guessed` };
  } catch (e) { return { ...item, readError: `could not parse: ${(e as Error).message}` }; }
  const z = stripZeroWidth(item.text);
  item.text = z.text; item.hidden.push(...z.hidden.map((h) => `(zero-width characters inside) ${h}`));
  if (z.hidden.length) item.notes.push(`${z.hidden.length} line(s) with zero-width characters: removed and flagged`);
  return item;
}
