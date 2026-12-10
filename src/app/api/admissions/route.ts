import { NextResponse } from "next/server";
import {
  appendAdmissionOutcome,
  persistAdmission,
  recordAdmissionCounter,
  notifyAdmission,
  syncAdmissionToRegistry,
  type AdmissionRecord,
} from "@/lib/admissions";
import { checkRateLimit } from "@/lib/rate-limit";
import { newReference } from "@/lib/reference";
import { isLikelyBot, parseAdmission } from "@/lib/validation";

/**
 * POST /api/admissions — the trainee path, Node artifact only.
 *
 * Same contract order as /api/enquiry, because it is the same promise:
 *   1. JSON parse            → 400 invalid_json
 *   2. honeypot + render age → 400 generic rejection
 *   3. rate limit (per IP)   → 429 + Retry-After
 *   4. schema                → 400 with a field-keyed error map
 *   5. durable append        → 503 store_unavailable on failure
 *   6. notify staff          → never changes the status code
 *   7. registry handoff      → never changes the status code
 *   8. 201 { ok: true, reference, notified, registry }
 *
 * The registry status is reported because an operator needs to know whether the
 * person reached the workers database; it is not a failure of the submission.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const GENERIC_REJECTION =
  "We couldn't accept this submission. Please reload the page and try again.";
const STORE_UNAVAILABLE =
  "Your request could not be saved, so it was not sent. Please try again, or call MITT on 74163 42020.";
const RATE_LIMITED =
  "Too many requests have been sent from this connection. Please wait a few minutes and try again.";
const MALFORMED =
  "We couldn't read that request. Please reload the page and submit the form again.";

const NOTIFY_BUDGET_MS = 6000;

function reply(body: Record<string, unknown>, status: number, headers?: Record<string, string>) {
  return NextResponse.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const firstHop = forwarded?.split(",")[0]?.trim();
  if (firstHop) return firstHop;
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export async function POST(request: Request): Promise<NextResponse> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return reply({ ok: false, error: "invalid_json", message: MALFORMED }, 400);
  }

  if (isLikelyBot(payload)) {
    return reply({ ok: false, error: "submission_rejected", message: GENERIC_REJECTION }, 400);
  }

  const limit = checkRateLimit(clientKey(request));
  if (!limit.allowed) {
    return reply({ ok: false, error: "rate_limited", message: RATE_LIMITED }, 429, {
      "retry-after": String(limit.retryAfterSeconds),
    });
  }

  const parsed = parseAdmission(payload);
  if (!parsed.ok) {
    if (parsed.reason === "bot_check") {
      return reply({ ok: false, error: "submission_rejected", message: GENERIC_REJECTION }, 400);
    }
    return reply(
      {
        ok: false,
        error: "validation_failed",
        message: "Please check the highlighted fields and submit again.",
        fields: parsed.fieldErrors,
      },
      400,
    );
  }

  const reference = newReference();
  const submittedAt = new Date().toISOString();
  const source =
    typeof payload === "object" && payload !== null && "src" in payload
      ? String((payload as { src?: unknown }).src ?? "").slice(0, 24) || null
      : null;

  const record: AdmissionRecord = {
    ...parsed.data,
    reference,
    submittedAt,
    source,
    registrySync: "not-configured",
  };

  try {
    await persistAdmission(record);
  } catch {
    console.error(`[admissions] store_unavailable ref=${reference} at=${submittedAt}`);
    return reply({ ok: false, error: "store_unavailable", message: STORE_UNAVAILABLE }, 503);
  }

  console.info(`[admissions] stored ref=${reference} at=${submittedAt} trade=${record.trade}`);

  /* Staff and registry both start after the record is safe. Both are non-fatal. */
  const notification = await Promise.race([
    notifyAdmission(record),
    new Promise<{ ok: false; channel: "none"; error: string }>((resolve) =>
      setTimeout(() => resolve({ ok: false, channel: "none", error: "budget_exceeded" }), NOTIFY_BUDGET_MS),
    ),
  ]);

  const registrySync = await syncAdmissionToRegistry(record);
  await appendAdmissionOutcome(record, { registrySync, notified: notification.ok });
  await recordAdmissionCounter({ ...record, registrySync });

  console.info(
    `[admissions] ref=${reference} notified=${notification.ok} registry=${registrySync}`,
  );

  return reply(
    { ok: true, reference, notified: notification.ok, registry: registrySync },
    201,
  );
}

export function GET(): NextResponse {
  return reply({ ok: false, error: "method_not_allowed" }, 405, { allow: "POST" });
}

export function PUT(): NextResponse {
  return GET();
}

export function PATCH(): NextResponse {
  return GET();
}

export function DELETE(): NextResponse {
  return GET();
}
