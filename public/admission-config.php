<?php
/**
 * MITT website — admissions endpoint configuration (Apache + PHP static host).
 *
 * CONTAINS NO SECRET. Every credential below is empty on purpose; the registry
 * ingest secret is read from the environment, never committed.
 *
 * Rules this file encodes:
 *  - a failure to configure a notification channel must never lose a lead;
 *  - a failure to reach the registry must never lose a lead either — the JSONL
 *    copy is the durable record, and the sync status is written beside it.
 */

declare(strict_types=1);

/* ---- staff notification ------------------------------------------------- */

/** Where a new trade-test request is mailed. */
if (!defined('MITT_ADMISSION_TO_EMAIL')) {
    define('MITT_ADMISSION_TO_EMAIL', 'mittvizag@gmail.com');
}

/**
 * Sender. MUST be an address on the deployed domain, or SPF/DMARC alignment
 * fails and Gmail files the alert as spam.
 *
 * Measured state of metkan.in: no MX, no SPF TXT, no DMARC. Sending as
 * @metkan.in therefore yields a neutral SPF result. Either add
 * `v=spf1 include:_spf.mail.hostinger.com ~all` in hPanel, or configure
 * authenticated SMTP. The lead is stored either way.
 */
if (!defined('MITT_ADMISSION_FROM_EMAIL')) {
    define('MITT_ADMISSION_FROM_EMAIL', 'website@metkan.in');
}

if (!defined('MITT_ADMISSION_FROM_NAME')) {
    define('MITT_ADMISSION_FROM_NAME', 'MITT website');
}

/* ---- internal candidate database handoff --------------------------------- */

/**
 * Base URL of the internal application and the shared signing secret.
 *
 * Leave both empty until the internal application is reachable over HTTPS.
 * While they are empty the endpoint records `registrySync: not-configured` and
 * still stores the lead — a public website must never depend on an internal
 * system being up in order to accept a visitor's request.
 */
if (!defined('MITT_REGISTRY_INGEST_URL')) {
    define('MITT_REGISTRY_INGEST_URL', getenv('MITT_REGISTRY_INGEST_URL') ?: '');
}

if (!defined('MITT_REGISTRY_INGEST_SECRET')) {
    define('MITT_REGISTRY_INGEST_SECRET', getenv('MITT_REGISTRY_INGEST_SECRET') ?: '');
}

/* ---- storage ------------------------------------------------------------ */

/**
 * Lead directory, deliberately OUTSIDE the docroot: `public_html/../var` is the
 * domain root on Hostinger, so no URL can reach it.
 */
if (!defined('MITT_ADMISSION_DIR')) {
    define('MITT_ADMISSION_DIR', getenv('MITT_ADMISSION_DIR') ?: dirname(__DIR__) . '/var/admissions');
}

if (!defined('MITT_ADMISSION_CONSENT_VERSION')) {
    define('MITT_ADMISSION_CONSENT_VERSION', '2026-12');
}

/** Seconds allowed for the registry call. */
if (!defined('MITT_ADMISSION_HANDOFF_TIMEOUT')) {
    define('MITT_ADMISSION_HANDOFF_TIMEOUT', 3);
}
