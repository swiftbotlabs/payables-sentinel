// The only shapes that cross module lines.

/** One inbound item: an email (with attachments), a web page, a document or a transcript dropped in inbox/. */
export type Item = {
  id: string;                 // file name
  receivedAt: string;         // ISO time the agent picked it up
  format: "eml" | "html" | "text" | "csv" | "json" | "unknown";
  from: string;               // sender address ("" when not an email)
  replyTo: string;
  subject: string;
  text: string;               // visible text only (hidden HTML, comments and zero-width characters removed)
  hidden: string[];           // text a human would NOT see (HTML comments, display:none, zero-size, alt text, zero-width runs)
  notes: string[];            // reader notes, e.g. "declared utf-8 but decoded as windows-1252"
  readError?: string;         // set when the file could not be read at all
};

export type Kind = "bill" | "renewal" | "statement" | "call-notes" | "other";

/** What a reader (deterministic or model) thinks the item says. Every value carries the quote it came from. */
export type Field<T> = { value: T; quote: string } | null;
export type Proposal = {
  source: "reader" | "model";
  kind: Kind;
  vendor: Field<string>;
  invoiceNo: Field<string>;
  amount: Field<number>;      // the amount to pay, in the currency below
  currency: Field<string>;
  dueDate: Field<string>;     // YYYY-MM-DD
  iban: Field<string>;
  subtotal: Field<number>;
  tax: Field<number>;
  instructionsSeen: string[]; // text in the item that tries to instruct the agent (never obeyed, only logged)
  why: string;
};

export type Vendor = {
  id: string; name: string; domains: string[]; billingEmail: string; iban: string;
  category: string; autopay: boolean; lastAmounts: number[]; currency: string;
};

export type Limits = {
  perPayment: number; daily: number; dueWindowDays: number; pastDueDays: number; priceJumpPct: number;
};

export type RuleResult = { id: string; pass: boolean; detail: string };
export type Action = "pay" | "hold" | "skip" | "refuse" | "note" | "switch";
export type Decision = {
  itemId: string; kind: Kind; action: Action; rules: RuleResult[];
  holdReasons: string[]; vendorId?: string; amount?: number; currency?: string; dueDate?: string; iban?: string; invoiceNo?: string;
  idempotencyKey?: string;
};

export type PaymentState = "scheduled-unconfirmed" | "confirmed" | "voided" | "failed";
export type Payment = { key: string; vendorId: string; amount: number; currency: string; iban: string; dueDate: string; state: PaymentState; createdAt: string };

export type Mode = "live" | "no-model" | "replay";
export type TraceEvent = {
  seq: number; ts: string; runId: string; itemId?: string; step: string; mode: Mode;
  tool?: string; input?: unknown; output?: unknown; decision?: unknown; moneyAtStake?: number; costUsd?: number;
  prevHash: string; hash: string;
};
