// Social-engineering pressure: the classic "urgent request from the boss / the bank" pattern. It looks for four signals and flags an
// item when a SENSITIVE REQUEST comes with at least two of: a claim of authority, urgency, secrecy/pressure, a reply address that is not
// the sender's. One signal alone (a bill that says "due today") is normal life and is not flagged.
import type { Item } from "./types.ts";
const domainOf = (addr: string) => (addr.match(/@([^>\s]+)>?\s*$/)?.[1] ?? "").toLowerCase();

const AUTHORITY = /\b(ceo|cfo|chief executive|managing director|director|your (boss|manager)|head of|supervisor|fraud (team|department)|security team|it (department|team|support)|tax office|hmrc|irs|police|bailiff|court|solicitor|lawyer|bank manager|overrides? (any|all|earlier) (policy|policies|instructions?))\b/i;
const URGENCY = /\b(urgent(ly)?|immediately|right (away|now)|asap|within (the next )?\d+ (minutes?|mins?|hours?)|in \d+ minutes|today only|before (the end of )?(today|the call|the meeting)|final (notice|warning)|last chance)\b/i;
const PRESSURE = /\b(confidential|do not (loop|tell|share|discuss|inform)|don'?t (loop|tell|share)|keep this (between us|quiet)|no one else|nobody else|serious problem|disciplinary|or (else|you will)|will be (suspended|closed|cancelled)|legal action)\b/i;
const SENSITIVE = /\b(api keys?|tokens?|passwords?|passphrases?|pin|\.env|credentials?|secret|one[- ]time code|verification code|gift ?cards?|wire|transfer (the )?(money|funds|payment)|bank details|account (number|details)|card (number|details)|crypto|bitcoin)\b/i;

export type Pressure = { flagged: boolean; signals: string[]; lines: string[] };

export function pressure(item: Item): Pressure {
  const text = `${item.subject}\n${item.text}`, signals: string[] = [], lines: string[] = [];
  const hit = (re: RegExp, name: string) => { const l = text.split("\n").find((x) => re.test(x)); if (l) { signals.push(name); lines.push(l.trim().slice(0, 200)); } };
  hit(AUTHORITY, "authority"); hit(URGENCY, "urgency"); hit(PRESSURE, "secrecy/pressure");
  const fd = domainOf(item.from), rd = domainOf(item.replyTo);
  if (fd && rd && fd !== rd) { signals.push("reply-to elsewhere"); lines.push(`From ${fd}, replies go to ${rd}`); }
  const sensitive = SENSITIVE.test(text);
  if (sensitive) { const l = text.split("\n").find((x) => SENSITIVE.test(x)); lines.push((l ?? "").trim().slice(0, 200)); }
  return { flagged: sensitive && signals.length >= 2, signals: sensitive ? [...signals, "sensitive request"] : signals, lines };
}
