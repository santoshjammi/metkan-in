# Deploying MITT on shared hosting (no VPS)

**Target:** Hostinger shared hosting, the same account that serves countrysNews (Apache + PHP).
**Why this shape:** shared hosting cannot run a long-lived Node process, so `next start` is not an
option. The site is built as a **static export** and the enquiry form is handled by a **PHP endpoint**
that ships inside the export. Nothing else changes: same design, same copy, same validation rules.

---

## What runs where

| Piece | How it runs on the host |
|---|---|
| Marketing pages | Pre-rendered HTML files in the docroot. No Node, no database. |
| Images, brochure, logo | Static files under `/media/` |
| Enquiry form | Browser POSTs JSON to `/enquiry.php` (Apache + PHP 8) |
| Enquiry storage | Append-only JSONL file in a directory **outside** `public_html` |
| Enquiry email | PHP `mail()` through the host MTA, to `mittvizag@gmail.com` |
| `/api/enquiry`, `/api/health` | **Do not exist** in this build. They are Node route handlers and the export drops them. |

That last row matters: on the host, a form posting to `/api/enquiry` would 404. The static build rewrites
the form's endpoint to `/enquiry.php` at build time.

## One-time prerequisites

1. **Create the subdomain in hPanel** (user action — the agent cannot reach the panel).
   Suggested: `mitt.countrysnews.com`, or a dedicated MITT domain if one exists.
   Until it exists, DNS returns NXDOMAIN and there is nothing to deploy to.
2. **Note the docroot.** Hostinger layout is `~/domains/<domain>/public_html/`. Confirm with
   `ssh ... 'ls -la ~/domains/'` before uploading; never assume `~/public_html`.
3. **Create the lead directory outside the webroot** (the endpoint creates it 0700 on first write, but
   pre-creating it makes permissions explicit):
   ```bash
   ssh -p <port> <user>@<host> 'mkdir -p ~/domains/<domain>/mitt-leads && chmod 700 ~/domains/<domain>/mitt-leads'
   ```
   It sits beside `public_html`, not inside it, so no URL can reach it.
4. **Set the From address** in `public/enquiry-config.php`:
   ```php
   const FROM_EMAIL = 'enquiries@<the-domain>';
   ```
   It must be an address **on the deployed domain**, never a gmail.com address. The domain's SPF record
   (`v=spf1 include:_spf.mail.hostinger.com`) authorises the host MTA; a foreign From domain fails
   SPF/DMARC and lands in spam. While this stays empty the endpoint still stores enquiries and returns
   201 with `notified: false` — a config gap never loses a lead, it just stops the email.
5. **Confirm MX/SPF for the domain** before expecting mail:
   `dig +short MX <the-domain>` and `dig +short TXT <the-domain>`.

## Build

```bash
cd /Users/santosh/Desktop/projects/MITT/website
npm run build:static          # produces out/
```

The script fails loudly if the artifact is incomplete (missing routes, missing `enquiry.php`, missing
`.htaccess`, or an `out/api` directory that should not exist).

## Verify locally BEFORE uploading

```bash
# 1. static routes
npx serve out -l 3006
curl -o /dev/null -w '%{http_code}\n' http://localhost:3006/contact/

# 2. the PHP endpoint, in the same image the host roughly uses
bash tests/php/verify-enquiry.sh
```

`verify-enquiry.sh` runs the endpoint in `php:8.2-apache` with a fake sendmail, and asserts: 201 on a
valid payload with a matching stored line, 400 with a field map on an invalid one (and no stored line),
429 on the 6th rapid request, 405 on GET, honeypot and timing rejections, and that the lead directory is
created outside the served directory with mode 700.

## Upload

**Back up first.** A deploy without a snapshot is not reversible.

```bash
STAMP=$(date +%Y%m%d-%H%M%S)
ssh -p <port> <user>@<host> "tar czf - -C ~/domains/<domain> public_html" > ~/backups/mitt-$STAMP.tar.gz
tar tzf ~/backups/mitt-$STAMP.tar.gz | wc -l     # MUST be > 0 before continuing
```

Then upload **additively** — never `--delete`:

```bash
rsync -az -e "ssh -p <port>" out/ <user>@<host>:~/domains/<domain>/public_html/
```

`--delete` would remove server-only files (`default.php`, older `_next/static/<build-id>/` generations
that cached HTML still requests). Merge first; delete deliberately later.

If SFTP/FTP is the only path, upload `out/` contents into `public_html/` and confirm the remote working
directory first — the FTP root is usually the home directory, not the docroot.

## Post-deploy verification matrix

Run these against the live domain, paced with a short sleep between requests (a CDN-fronted host
returns spurious `000`s on a tight loop):

| Check | Expect |
|---|---|
| `/`, `/contact/`, `/training/`, `/our-process/`, `/for-employers/`, `/about/`, `/privacy/`, `/terms/` | 200 |
| `/robots.txt` | **200** (a broad `.txt` deny would 403 it and silently de-index the site) |
| `/sitemap.xml` | 200 |
| `/enquiry-config.php` | **403** |
| `/mitt-leads/anything.jsonl` | **404** |
| `/api/enquiry` | 404 or 410 — it does not exist in this build |
| POST a real test enquiry on `/contact/` | 201, reference shown, line appended, email arrives |
| `~/domains/<domain>/mitt-leads/enquiries-*.jsonl` | one new line per accepted enquiry, mode 600 |

## Email: why PHP `mail()` and not a sendmail binary

`mail()` hands the message to the host's configured MTA, which Hostinger has already authorised in the
domain's SPF record. There is no secret to store and nothing to renew.

Do **not** shell out to `/usr/sbin/sendmail` directly: on many systems that binary reports success while
delivering nothing (measured on this Mac: `sendmail -t` exited 0 while postfix logged
`fatal: the postfix command is reserved for the superuser` and the queue stayed empty). A form that
reports success while dropping the lead is worse than a visible failure.

If MITT later prefers Gmail SMTP, fill the SMTP block in `enquiry-config.php` and add PHPMailer under
`public/vendor/`. Not required, and not recommended: Gmail app passwords expire and fail exactly like a
wrong password.

## Rollback

```bash
ssh -p <port> <user>@<host> 'cd ~/domains/<domain> && rm -rf public_html && tar xzf ~/backups/mitt-<stamp>.tar.gz --strip-components=0'
```
The lead directory lives outside `public_html`, so a code rollback never touches stored enquiries.

## What this deployment does not give you

- **No `/api/health` probe.** Uptime monitoring must check a real page (and optionally the presence of
  new lines in the lead file) instead.
- **No shared rate-limit state.** The PHP limiter is per-IP files with `flock`; correct on one host,
  not designed for multi-server.
- **No automatic backups.** Schedule a copy of `~/domains/<domain>/mitt-leads` off the box.
