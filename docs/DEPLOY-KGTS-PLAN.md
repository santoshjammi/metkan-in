# Hosting metkan.in on kgts-macbook-pro — assessment and cutover plan

Status: **plan only, nothing changed.** Evidence gathered 2026-12-04 from this machine, the live
site, and `kgts-macbook-pro` over SSH.

---

## 1. What is live today

| Item | Evidence |
|---|---|
| Host | `server: hcdn`, `platform: hostinger`, `panel: hpanel` — Hostinger shared hosting |
| Stack | Next.js 16 static export (`_next/static/chunks/turbopack-*.js`, no Node runtime) |
| Deploy timestamp | `last-modified: Sun, 01 Nov 2026 11:24:22 GMT` |
| HTML weight | 157,779 bytes on `/` |
| Form handler | `GET /enquiry.php` → **405**, `OPTIONS` → **204** `allow: POST, OPTIONS`, `POST {}` → **400** `{"ok":false,"error":"submission_rejected"}` — PHP on Apache, working |
| Server API | `/api/health` → **404** — confirms there is no Node process behind the site |
| DNS authority | `NS helios.dns-parking.com`, `aster.dns-parking.com` — **Hostinger, not Cloudflare** |
| Records | apex `A 88.222.243.155`, `A 93.127.173.106`; `AAAA ×2` (2a02:4780:…); `www` CNAME → `metkan.in.cdn.hstgr.net` |
| Mail | **no MX, no TXT/SPF, no DMARC, no CAA** on the zone |
| Registrar | HOSTINGER, created 2026-10-30, expiry 2029-10-30 |

Source of truth: `/Users/santosh/Desktop/projects/MITT/website`
(origin `github.com/santoshjammi/metkan-in.git`, HEAD `c94bc98`).

The repo is one codebase with **two artifacts**, chosen by `NEXT_OUTPUT`:

- unset → Node server build: `next build` + `next start`, with `/api/enquiry`, `/api/health`
- `NEXT_OUTPUT=export` → static artifact in `out/` (6.1 MB), `/api` routes dropped,
  form posts to `public/enquiry.php`

So hosting on kgts does **not** need Apache/PHP — it means switching to the Node artifact,
which carries a real API instead of the PHP shim.

## 2. What kgts-macbook-pro already provides

| Capability | State |
|---|---|
| Host / user | `kgts-MacBook-Pro.local`, macOS 15.8.4, user `kgt` |
| Hardware | 16 GB RAM, 140 GB free on `/System/Volumes/Data` |
| Node | `v22.13.1` at `/usr/local/bin/node` — meets Next 16's Node ≥ 20.9 |
| Tunnel | `cloudflared 2026.11.0`, launchd `com.saiameya.cloudflared`, tunnel `523867b7-2ef8-4b6d-ba94-420bc7f55143` |
| Tunnel ingress | 7 hostnames on `makeoptimizer.tech` + `http_status:404` catch-all |
| Service pattern | launchd `com.saiameya.*` jobs with `KeepAlive`, logs under `~/ci/logs/`, apps under `~/apps/` (rip, ristorante, ristoranteDiscovery) |
| Free ports | 3210, 3220, 3221, 3230 |
| Always-on aids | `com.saiameya.keepawake` loaded; on AC power |
| Mail credential | **absent** — `security find-generic-password -s mitt-smtp` → item not found |

Two pre-existing conditions worth naming (not caused by this task, and not to be fixed inside it):

- load average **47 / 37 / 41**; the Docker VM (`Virtualization.framework`) is the hot process at ~110 % CPU.
- `rip-web` and `omniroute` containers report **unhealthy**.
- `~/.cloudflared/config.yml` still routes `ristorante.makeoptimizer.tech → localhost:3000` and
  `api-ristorante → localhost:4000`, and **nothing is listening on either port**. Those two rules are
  dead; editing that file is a good moment to note it, not necessarily to fix it.

## 3. The one real blocker: DNS authority

A Cloudflare Tunnel can only serve a hostname whose zone lives in the **same Cloudflare account**.
`metkan.in` is delegated to Hostinger's nameservers, so today:

- the existing tunnel cannot be pointed at `metkan.in`, and
- `cloudflared tunnel route dns` will fail until the zone is added.

Nothing else in this plan is blocked. Options for the domain:

**A. Move the zone to Cloudflare (required for "metkan.in served by kgts").**
Low risk here *because the zone is nearly empty*: no MX, no SPF/DMARC, no CAA — the only records
that matter are the two apex A records, the two AAAA records and the `www` CNAME, and all of them
are replaced by the tunnel anyway. There is no email to break.

**B. Keep DNS at Hostinger, host a copy on kgts under a different name**
(`metkan.makeoptimizer.tech`, already inside the tunnel's zone, or tailnet-only). Zero DNS risk,
but `metkan.in` stays on Hostinger — this is a staging/preview, not a migration.

**C. Apex CNAME from Hostinger to the tunnel** — not viable. The apex cannot CNAME portably, and
Cloudflare would need the zone to issue an edge certificate for `metkan.in`.

## 4. Workstreams (in dependency order)

### W1 — Zone migration (Cloudflare dashboard + Hostinger registrar)
1. Add `metkan.in` as a zone in the Cloudflare account that owns tunnel `523867b7-…` (free plan).
2. Import: apex `A ×2`, `AAAA ×2`, `www CNAME`. **Do not** carry `metkan.in.cdn.hstgr.net` forward.
3. **Verify first** whether the zone already exists in that account — no Cloudflare API token is
   stored on this machine or in kgts's keychain, so this has to be a dashboard check.
4. Flip nameservers at Hostinger (hPanel → Domain → Nameservers → custom) to the pair Cloudflare assigns.
5. Keep the Hostinger site files untouched for 30 days as rollback.
   **Rollback:** set NS back to `helios`/`aster.dns-parking.com`.

Propagation is minutes-to-hours; nothing else in this plan has to wait for it, but the public
cutover does.

### W2 — Build and stage on kgts (server artifact, not the export)
Run **on kgts**, under `~/apps/metkan` — never `~/Desktop` or `~/Documents` (macOS TCC hangs
launchd-spawned processes there instead of erroring):

```bash
git clone https://github.com/santoshjammi/metkan-in.git ~/apps/metkan
cd ~/apps/metkan && npm ci
NEXT_PUBLIC_SITE_URL=https://metkan.in npm run build      # NOT build:static
```

`NEXT_PUBLIC_SITE_URL` is baked in at build time and drives canonical, `og:url` and `/api/health`;
build it wrong and every page advertises the wrong origin. Verify the artifact has a server build
(`.next/BUILD_ID` present, no `out/`), then start it once by hand on port 3220 and curl
`/api/health` and `/` on `127.0.0.1`.

### W3 — launchd service
New `~/Library/LaunchAgents/com.saiameya.metkan.web.plist`, modelled on
`com.saiameya.saga.asus.web`: `ProgramArguments` = `/usr/local/bin/node …/next/dist/bin/next start -p 3220`,
`WorkingDirectory` `~/apps/metkan`, `RunAtLoad`, `KeepAlive`, logs to `~/ci/logs/metkan.{out,err}.log`.
Environment must be in the plist (`launchd` reads it at load; `kickstart -k` cannot change it):
`NEXT_PUBLIC_SITE_URL`, `MITT_LEAD_DIR=/Users/kgt/apps/metkan/var/enquiries`, and the mail settings from W5.
Proof of service = `lsof -nP -iTCP:3220 -sTCP:LISTEN` **plus** an HTTP 200 from `127.0.0.1:3220`.

### W4 — Tunnel ingress
Add to `~/.cloudflared/config.yml` (above the `http_status:404` catch-all):

```yaml
  - hostname: metkan.in
    service: http://127.0.0.1:3220
  - hostname: www.metkan.in
    service: http://127.0.0.1:3220
```

`www` should get a Cloudflare redirect rule to the apex so canonical and the sitemap stay one origin.

**Locally-managed ingress needs a reload, and that reload is the riskiest 5 seconds in this plan:**
this cloudflared has no config hot-reload, and one process carries all seven `makeoptimizer.tech`
hostnames. Either accept a short blip on a quiet window, or run a second `cloudflared` replica with
the new config, wait for both connections, then stop the old one.

Then route DNS (`cloudflared tunnel route dns 523867b7-… metkan.in`) and **read the record back** —
`route dns` silently honours a `tunnel:` key in `config.yml` and can point the name at a different
tunnel than the one you named.

### W5 — Enquiry form and mail (the capability we actually gain *and* lose)
Server mode replaces `/enquiry.php` with `POST /api/enquiry`, which:
- appends JSONL to `MITT_LEAD_DIR` (`enquiries-YYYY-MM.jsonl`, 0600) — durable write before the 201;
- then notifies over webhook (`MITT_NOTIFY_WEBHOOK`) or SMTP (`MITT_SMTP_*` + `MITT_NOTIFY_TO`),
  reading password from Keychain service `mitt-smtp` when the env var is absent;
- has an in-process rate limiter (`MITT_RATE_LIMIT_MAX` / `_WINDOW_MS`).

Nothing is configured yet: **no `mitt-smtp` item exists on either machine**, only `hirex-smtp` and
`saga-smtp`. Today's mail is Hostinger-side `mail()` from PHP.

Two options, and the choice has a deliverability consequence:
1. **Gmail app password** (what `scripts/setup-mail.sh` defaults to) — free, works immediately, but
   the `From:` is the Gmail address, not `website@metkan.in`.
2. **`website@metkan.in` over Hostinger SMTP** — the repo already sends `From: website@metkan.in`,
   but the zone has **no SPF and no DKIM**, so this will be spam-filtered until those records exist.
   That gap is already documented in commit `c94bc98`.

Whichever is chosen, the credential goes in through `scripts/setup-mail.sh` (prompted, never in argv,
never in a file), or as launchd `EnvironmentVariables` if the Keychain proves unreadable from a
launchd-spawned process.

### W6 — Make it survivable, then audit
- **Leads backup:** `scripts/backup-leads.sh` on a schedule; `var/enquiries` is the only copy of
  employer enquiries and it lives on one laptop disk.
- **Watchdog:** the existing `keepawake` + `KeepAlive` pattern, plus a liveness check on
  `/api/health` (it is a real route in server mode).
- **Post-cutover audit:** run the standing **ACE SEO + AEO + EEAT** pass against the tunnel-served
  origin before announcing, comparing origin and edge (Cloudflare caches more aggressively than hcdn,
  and HSTS `preload` is already in the app's headers — a mistaken plaintext origin is unforgiving).
- **Doc reconciliation:** `docs/BUILD-SPEC.md` §5 currently says *"No public deployment. Local
  production build + preview only."* That contradicts the live site and would contradict this
  cutover. It needs updating in the same change, not silently ignored.

## 5. What we gain, what we'd be giving up

Gains: one deploy path we own, no shared-hosting file sync, real `/api/enquiry` with durable writes
and rate limiting, structured logs, and the same tunnel/TLS pattern as the rest of our apps.

Costs, stated plainly:

- **A client's lead-generation site would run on a laptop.** Uptime becomes laptop + home network +
  tunnel. Hostinger's hcdn is a CDN with a support contract; this is one machine that already
  reports load 47 and has two unhealthy containers.
- **Leads move from Hostinger's disk to `~/apps/metkan/var/enquiries`** — one disk, no offsite copy
  until W6 lands. That is the single most important thing not to get wrong.
- **Mail has to be re-established** where it currently just works, with an SPF/DKIM decision attached.
- **Every future ship becomes `git pull` + rebuild + restart on that host**, not an rsync of `out/`.
- **Two live copies are an SEO defect**, not a fallback: canonical is `https://metkan.in/`, so if
  Hostinger keeps answering after the NS flip, one of them must be a redirect, not a second site.

## 6. Recommendation

Do **A + W2–W6**, and do W2/W3/W5 (build, service, mail) *before* the DNS flip so the cutover is a
DNS change and nothing else. Until mail is proven end-to-end with a real test enquiry read back from
the JSONL, do not flip DNS.

If the goal is only "let us see it on our own machine", do **B** instead: `metkan.makeoptimizer.tech`
behind the existing tunnel, no DNS change, no mail change, no client exposure.

## 7. Decisions needed from Santosh

1. **Cutover or copy?** Full move of `metkan.in` to kgts (option A), or a preview copy on
   `metkan.makeoptimizer.tech` (option B)?
2. **DNS migration approved?** Nameservers move from Hostinger to Cloudflare. Nothing else on the
   domain depends on it (no MX, no TXT), and rollback is a nameserver flip.
3. **Which mailbox** for enquiry notifications — Gmail app password now, or `website@metkan.in`
   *after* SPF/DKIM are added?
4. **Tunnel restart window** — is a brief interruption of all `makeoptimizer.tech` sites acceptable,
   or should the new ingress go in via a second replica?

---

## 8. Execution log — W2 and W3 complete (2026-12-29)

Done and verified on kgts; **nothing public has changed**. `metkan.in` still resolves to
Hostinger and serves the Apache artifact, so the two hosts are not yet in conflict.

**W2 — build and stage**

| Fact | Value |
|---|---|
| Path | `/Users/kgt/apps/metkan` (not `~/Desktop`/`~/Documents` — TCC) |
| Commit | `c94bc98` — deliberately the same commit the Hostinger site serves |
| Build | server artifact, `NEXT_PUBLIC_SITE_URL=https://metkan.in`; `.next/BUILD_ID` present |
| Canonical baked | `https://metkan.in` (verified inside the build) |
| Node | `v24.22.3` at `/Users/kgt/.local/node/current/bin/node` |

Two deviations from the plan, both deliberate:

1. **`npm ci` needs an isolated cache on this host.** The shared `~/.npm` cache is owned by the wrong
   uid and fails with `EACCES` / `File exists` mid-install. `npm ci --cache ~/.npm-cache-mitt` is the
   workaround used. The real fix is the `chown` npm prints, which needs the owner's password.
2. **`public/enquiry.php` and `public/enquiry-config.php` were deleted in the deployment.** They exist
   only for the Apache artifact, and a Node server serves everything in `public/` — observed
   `/enquiry-config.php` returning **200**. After removal both return **404**.

**W3 — launchd service**

| Fact | Value |
|---|---|
| Label | `com.saiameya.metkan.web` |
| Port | `3220`, bound to **`127.0.0.1` only** (`-H 127.0.0.1`); LAN `192.168.68.50:3220` refuses |
| Logs | `~/ci/logs/metkan.{out,err}.log` |
| Env in plist | `NEXT_PUBLIC_SITE_URL`, `MITT_LEAD_DIR=/Users/kgt/apps/metkan/var/enquiries` (0700) |
| Template | `deploy/com.saiameya.metkan.web.plist` in this repo |

Verified through the service: `/` 200, `/contact` 200, `/robots.txt` 200, `/api/health` 200
(`leadStoreWritable: true`, `siteUrlConfigured: true`, `notifyConfigured: false`),
`/enquiry-config.php` 404, `/enquiry.php` 404, `/mitt-leads/x` 404.

**Still outstanding:** W1 (DNS migration, owner action), W4 (tunnel ingress — needs the DNS decision
first, and a restart window for the seven `makeoptimizer.tech` hostnames), W5 (mail), W6 (backups).

## 9. Execution log — W4 preview complete (2026-12-29)

`https://metkan.makeoptimizer.tech` now serves MITT **from kgts**, with no change to `metkan.in`.
Verified from outside the host:

| Route | Result |
|---|---|
| `/` | 200 — serves the real page ("Skilled Hands. Stronger Industries.") |
| `/api/health` | 200 — `leadStoreWritable: true`, `siteUrlConfigured: true` |
| `/robots.txt`, `/sitemap.xml` | 200 |
| `/enquiry-config.php`, `/mitt-leads/x` | 404 |
| `/contact/`, `/training/`, `/about/` | 308 → the trailing-slash form (server mode has `trailingSlash: false`) |

How it was done without dropping the existing seven hostnames:

1. New ingress written to `deploy/cloudflared-config.new.yml` — existing entries reproduced
   byte-for-byte, three MITT entries appended **before** the `http_status:404` catch-all.
2. `diff` proved the change was additions only.
3. Started a second replica on the new config; `cloudflared tunnel info` showed two connectors.
4. Replaced `config.yml` with the new content and restarted the launchd service, leaving one
   connector on one config. **Two replicas with different configs is a trap:** a request routed to
   the old connector hits its catch-all and 404s, so the new hostname works only some of the time.
5. `cloudflared tunnel route dns` for the preview hostname, then read the CNAME back.

Backups: `~/.cloudflared/config.yml.bak.metkan-<stamp>`.

**Pre-existing, not caused by this change:** four hostnames on this tunnel answer **502** because
their ports are not listening — `api-ristorante` (4000), `ristorante` (3000), `discovery` (3040),
`rip` (3010). Measured before and after the config change: identical. `workers`, `saga` and
`support` answer 200 as before.

**Still outstanding:** W1 (nameserver move to Cloudflare — owner action), W5 (mail for
`/api/enquiry`; `notifyConfigured` is false), W6 (backups of `var/enquiries`).

## 10. Mail: forward-only addresses (free)

MITT does not want paid mailboxes yet. The requirement is **inbound redirection only**: every
`@metkan.in` address forwards to the single real inbox `metkanengg@gmail.com`. Professional
mailboxes are a later decision.

**Cloudflare Email Routing** is the free way to do this, and its **catch-all** rule means no
per-address work: `contact@`, `careers@`, `accounts@` and any address invented later all forward
immediately.

**Blocker:** Email Routing works by Cloudflare owning the zone's MX records. `metkan.in` is delegated
to `aster`/`helios.dns-parking.com`, so Cloudflare cannot receive mail for it at all. The zone must be
added to Cloudflare and the nameservers pointed at Cloudflare first.

Owner steps (dashboards the agent cannot reach):
1. Cloudflare → Add a site → `metkan.in` (free) → accept the imported A records.
2. Hostinger → Domains → `metkan.in` → Nameservers → Custom → the two Cloudflare nameservers.
3. Wait for the zone to show **Active**.

Then either run `scripts/setup-email-routing.sh` (needs a scoped `CLOUDFLARE_API_TOKEN` in Keychain
service `hermes-secret`), or do it in the dashboard: Email → Email Routing → Enable → add destination
`metkanengg@gmail.com` → create a catch-all rule → **click the verification email** Cloudflare sends
to that inbox.

**Receiving is not sending.** Email Routing has no outbound path, so the website's enquiry
notification still needs an SMTP credential (`MITT_SMTP_*` in the launchd plist). The `EAUTH` failure
observed on 2026-12-29 is that separate problem, not this one.
