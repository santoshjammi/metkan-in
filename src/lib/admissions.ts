import "server-only";

/**
 * Admissions: the trainee lead, from the form to the file, to staff, and to
 * the internal candidate database.
 *
 * Three separate steps with three separate failure modes, deliberately ordered:
 *
 *   1. **Store** (must succeed) — `var/admissions/admissions-YYYY-MM.jsonl`.
 *      A rejection here is reported to the visitor as 503. We never claim a
 *      submission we did not keep.
 *   2. **Tell staff** (optional) — webhook or SMTP, exactly the same env
 *      contract as the employer enquiry. A failure never fails the request: the
 *      lead is already durable, and making the visitor resubmit would only
 *      create a duplicate.
 *   3. **Hand to the registry** (optional) — HMAC-signed POST to the internal
 *      app. This is what puts the person in the workers database with their own
 *      submission date. If it is unconfigured or down, the lead still exists and
 *      the outcome is recorded on the record so an operator can replay it.
 *
 * Nothing here logs a name, a phone number or an email address.
 */

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createHmac } from "node:crypto";

import { istParts } from "./reference";
import { readSmtpConfig, readWebhookUrl, type NotifyResult, type SmtpConfig } from "./notify";
import type { AdmissionFields } from "./validation";

export const ADMISSION_STORE_VERSION = 1;
export const ADMISSION_DIR_FALLBACK = "./var/admissions";
export const CONSENT_VERSION = "2026-12";

export type RegistrySyncStatus = "sent" | "duplicate" | "failed" | "not-configured";

export interface AdmissionRecord extends AdmissionFields {
  reference: string;
  /** ISO-8601 instant the request was accepted. This is the record's creation date. */
  submittedAt: string;
  /** `?src=` from the page, when present. Never trusted for anything else. */
  source: string | null;
  registrySync: RegistrySyncStatus;
}

export function admissionStoreDirectory(): string {
  const configured = process.env.MITT_ADMISSION_DIR?.trim();
  const raw = configured && configured.length > 0 ? configured : ADMISSION_DIR_FALLBACK;
  return path.isAbsolute(raw) ? raw : path.resolve(process.cwd(), raw);
}

export function admissionFileName(submittedAt: string | Date): string {
  const date = submittedAt instanceof Date ? submittedAt : new Date(submittedAt);
  return `admissions-${istParts(date).yyyymm}.jsonl`;
}

/**
 * E.164 for Indian numbers, and a permissive pass-through for anything else.
 * Storage only — the website never validates against a carrier table.
 */
export function toE164(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  const plain = digits.replace(/\+/g, "");
  if (plain.length === 10) return `+91${plain}`;
  if (plain.length === 11 && plain.startsWith("0")) return `+91${plain.slice(1)}`;
  if (plain.length === 12 && plain.startsWith("91")) return `+${plain}`;
  return `+${plain}`;
}

/* ── 1. store ────────────────────────────────────────────────────────────── */

export interface PersistAdmissionResult {
  file: string;
  directory: string;
}

/** Throws on any failure. The route turns that into an honest 503. */
export async function persistAdmission(record: AdmissionRecord): Promise<PersistAdmissionResult> {
  const directory = admissionStoreDirectory();
  const file = path.join(directory, admissionFileName(record.submittedAt));

  const line = `${JSON.stringify({
    version: ADMISSION_STORE_VERSION,
    reference: record.reference,
    submittedAt: record.submittedAt,
    kind: "admission",
    fullName: record.fullName,
    phone: toE164(record.phone),
    email: record.email ?? null,
    trade: record.trade,
    experience: record.experience ?? null,
    when: record.when ?? null,
    heard: record.heard ?? record.source ?? null,
    consent: { version: CONSENT_VERSION, at: record.submittedAt },
    registrySync: record.registrySync,
  })}\n`;

  await mkdir(directory, { recursive: true, mode: 0o700 });
  await appendFile(file, line, { encoding: "utf8", mode: 0o600 });

  return { file, directory };
}

/* ── 2. tell staff ───────────────────────────────────────────────────────── */

const WEBHOOK_TIMEOUT_MS = 5000;

function admissionText(record: AdmissionRecord): string {
  return [
    "A new trade-test request was submitted on the MITT website.",
    "",
    `Reference:    ${record.reference}`,
    `Received (UTC): ${record.submittedAt}`,
    "",
    `Name:         ${record.fullName}`,
    `Phone:        ${toE164(record.phone)}`,
    `Email:        ${record.email ?? "Not provided"}`,
    `Trade:        ${record.trade}`,
    `Experience:   ${record.experience ?? "Not provided"}`,
    `Preferred:    ${record.when ?? "Not provided"}`,
    `Heard via:    ${record.heard ?? record.source ?? "Not provided"}`,
    "",
    "Call within one working day. The visitor agreed to be contacted about this enquiry.",
    "This message was generated automatically by the MITT website.",
    "",
  ].join("\n");
}

async function sendAdmissionWebhook(record: AdmissionRecord, url: string): Promise<NotifyResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event: "admission.created",
        reference: record.reference,
        submittedAt: record.submittedAt,
        text: admissionText(record),
        admission: record,
      }),
      signal: controller.signal,
    });

    if (!response.ok) return { ok: false, channel: "webhook", error: `http_${response.status}` };
    return { ok: true, channel: "webhook" };
  } catch (error) {
    const name = error instanceof Error && error.name === "AbortError" ? "timeout" : "request_failed";
    return { ok: false, channel: "webhook", error: name };
  } finally {
    clearTimeout(timer);
  }
}

async function sendAdmissionSmtp(record: AdmissionRecord, config: SmtpConfig): Promise<NotifyResult> {
  try {
    const nodemailerModule = await import("nodemailer");
    const nodemailer = nodemailerModule.default ?? nodemailerModule;
    const transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user && config.pass ? { user: config.user, pass: config.pass } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 6000,
    });

    await transport.sendMail({
      from: config.from,
      to: config.to,
      replyTo: undefined,
      subject: `Trade test request ${record.reference} — ${record.trade}`,
      text: admissionText(record),
    });

    transport.close();
    return { ok: true, channel: "smtp" };
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code).slice(0, 40)
        : "send_failed";
    return { ok: false, channel: "smtp", error: code };
  }
}

/** Never throws; a notification problem cannot cost the visitor their lead. */
export async function notifyAdmission(record: AdmissionRecord): Promise<NotifyResult> {
  const webhookUrl = readWebhookUrl();
  if (webhookUrl) {
    const result = await sendAdmissionWebhook(record, webhookUrl);
    if (result.ok) return result;
  }

  const smtp = readSmtpConfig();
  if (!smtp) return { ok: false, channel: webhookUrl ? "webhook" : "none", error: "not_configured" };

  return sendAdmissionSmtp(record, smtp);
}

/* ── 3. hand to the registry ─────────────────────────────────────────────── */

/* The registry refreshes its `_current` projections on insert, which on a real
 * dataset can take a couple of seconds. Three was too tight and produced a retry
 * for a request that had in fact succeeded. */
const REGISTRY_TIMEOUT_MS = 5000;

/**
 * POST the lead to the internal app so it becomes a candidate row whose
 * `created_at` is the submission instant, not the import instant.
 *
 * The signature is an HMAC over the exact bytes sent. The registry rejects
 * anything it cannot verify, so a misconfigured URL cannot turn into an open
 * write endpoint.
 */
export async function syncAdmissionToRegistry(record: AdmissionRecord): Promise<RegistrySyncStatus> {
  const base = process.env.MITT_REGISTRY_INGEST_URL?.trim();
  const secret = process.env.MITT_REGISTRY_INGEST_SECRET?.trim();
  if (!base || !secret) return "not-configured";

  const body = JSON.stringify({
    reference: record.reference,
    submittedAt: record.submittedAt,
    fullName: record.fullName,
    phone: toE164(record.phone),
    email: record.email ?? null,
    trade: record.trade,
    experience: record.experience ?? null,
    when: record.when ?? null,
    heard: record.heard ?? record.source ?? null,
    consentVersion: CONSENT_VERSION,
  });

  const signature = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  const url = `${base.replace(/\/$/, "")}/api/registry/admissions`;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REGISTRY_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-mitt-signature": signature },
        body,
        signal: controller.signal,
      });

      if (response.status === 201) return "sent";
      /*
       * 200 means "this reference is already in the ledger". For a reference we
       * are posting for the first time, that can only be our own earlier attempt
       * in this loop — the first one landed and its response was lost. Only a
       * first-try 200 is somebody else's lead.
       */
      if (response.status === 200) return attempt === 0 ? "duplicate" : "sent";
      /* 4xx is a contract problem: retrying would send the same rejected bytes. */
      if (response.status >= 400 && response.status < 500) return "failed";
    } catch {
      /* timeout or network: one retry, then give up honestly */
    } finally {
      clearTimeout(timer);
    }
  }

  return "failed";
}

/** The site's own count of leads by day and source — no third-party script. */
export async function recordAdmissionCounter(record: AdmissionRecord): Promise<void> {
  const directory = path.join(admissionStoreDirectory(), "counters");
  const day = record.submittedAt.slice(0, 10);
  const file = path.join(directory, `${day}.jsonl`);
  const line = `${JSON.stringify({
    reference: record.reference,
    trade: record.trade,
    heard: record.heard ?? record.source ?? null,
    registrySync: record.registrySync,
  })}\n`;

  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await appendFile(file, line, { encoding: "utf8", mode: 0o600 });
  } catch {
    /* Counters are a convenience, not a lead. Never fail the request over one. */
  }
}

/**
 * Append the outcome of the two best-effort steps beside the lead.
 *
 * The lead itself is never rewritten — the file stays append-only, and a reader
 * joins the lines on `reference`. This is how an operator can tell a lead that
 * reached the workers database from one that did not, without trusting a log.
 */
export async function appendAdmissionOutcome(
  record: AdmissionRecord,
  outcome: { registrySync: RegistrySyncStatus; notified: boolean },
): Promise<void> {
  const directory = admissionStoreDirectory();
  const file = path.join(directory, admissionFileName(record.submittedAt));
  const line = `${JSON.stringify({
    reference: record.reference,
    registrySync: outcome.registrySync,
    notified: outcome.notified,
  })}\n`;

  try {
    await appendFile(file, line, { encoding: "utf8", mode: 0o600 });
  } catch {
    /* The lead is already stored; losing the outcome note must not fail it. */
  }
}
