# Deployment readiness review — 2026-11-26

## Status

Local verification is recorded below. Public launch is conditional on production configuration and live-host verification. No deployment was performed. The local `.env` must remain unchanged.

## Local checks

Run from the project root on 2026-11-26 with PHP 8.4.0 and Node 24.15.0. CI is configured for Node 22.

| Check | Result |
| --- | --- |
| `composer check-platform-reqs` | Passed on PHP 8.4.0. |
| `composer lint:check` | Passed (Pint). |
| `npm ci` | Blocked: Windows returned `EPERM` unlinking `node_modules/lightningcss-win32-x64-msvc/lightningcss.win32-x64-msvc.node`. Retried once with the same result. |
| `npm run lint:check`, `npm run format:check`, `npm run types:check` | Not runnable because `npm ci` did not complete and ESLint, Prettier, and TypeScript executables are unavailable. |
| `npm run test:gps` | Blocked because dependency `typescript` is missing after the failed `npm ci`. |
| `php artisan test` | Blocked: PHPUnit reports it cannot open `vendor/autoload.php`, although the file exists and can be required directly by PHP. |
| `npm run build` | Not run because frontend dependencies are unavailable. |

The frontend install blocker appears tied to the local Windows filesystem or a process holding the native binary. Resolve that on the build machine (close processes using the file or use a clean checkout/build environment), then rerun the checks. Do not delete or replace project data to work around it. The PHPUnit bootstrap issue also needs resolution before release. These local results do not replace a clean CI run.

## Required before public launch

- Student public sign-up requires a COR upload (PDF/JPG/PNG, up to 5 MB). Set PHP's `upload_max_filesize` to at least 5 MB and `post_max_size` above 5 MB. Files use the private disk selected by `COR_STORAGE_DISK` under `student-cor/{student-id}`. Keep private storage writable, durable, shared by all app instances, and outside the public web root. Ephemeral hosts need a persistent private mount or private S3-compatible disk; local container storage can disappear on restart or redeploy. Apply the account-review migration before accepting sign-ups.
- Approval sends Laravel's password reset notification as a secure password setup link. Configure working SMTP credentials and a verified sender; `.env.example` uses the `log` mailer and will not deliver messages. The link lifetime follows the configured password broker expiry (60 minutes by default).
- Create the server `.env` from `.env.production.example` and replace all database and SMTP placeholders with real credentials. Never commit this file or its secrets.
- Set the production environment, disable debug, set the real HTTPS URL, secure session cookies, and configure a verified sender address.
- Exclude `public/hot`; deploy `public/build` and the complete intended application source with both lockfiles.
- Configure HTTPS, the `public/` web root, persistent uploads, server scheduler, and a supervised queue worker when using the database queue.
- Back up the production database and uploads, then verify both restores in a separate environment before applying migrations.
- Verify all four roles, access isolation, real email delivery, uploads, registration, schedules, notifications, reports, responsive layouts, real-device GPS behavior, automatic absences on controlled test classes, logs, backups, and restore on the deployed host.

`php artisan deployment:check` checks production configuration and local prerequisites only. A passing result does not prove email delivery, running scheduler/queue processes, safe web-server configuration, a working backup, or operational readiness.
