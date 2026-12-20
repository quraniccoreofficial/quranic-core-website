# Quranic Core — website, portal and admin

Live address: https://qc.quraniccoreofficial.workers.dev

The public site is static HTML generated from `quranic-core.html` (the single source) by `node build.mjs` (Node 18+, no dependencies). `build-extra.mjs` is run by `build.mjs` and generates the Blog, Arabic Learning Center, Arabic Names, Duas, Level Test, Time Zone Converter, Policies and the portal pages (login, forgot/reset password, admission, student, parent, admin).

The backend is a Cloudflare Worker (`worker.js`) with a D1 database. It serves the static files from `website/` and the API under `/api/*`. The same API code also exists as Pages Functions (`functions/api/[[path]].js`).

## Five sites, one database
The same code is deployed as five Workers on one account. The `PORTAL` variable in each `wrangler*.toml` decides what a site shows. All five share the same D1 database.

| Site | Address | Config | What it serves |
|---|---|---|---|
| Main website | https://qc.quraniccoreofficial.workers.dev | `wrangler.toml` | Public pages and the forms (admission, free trial, level test) only. No login, no dashboards. The menu links to the four portals. |
| Admin | https://admin.quraniccoreofficial.workers.dev | `wrangler.admin.toml` | Admin login and the admin portal. Runs the daily cron. |
| Students | https://students.quraniccoreofficial.workers.dev | `wrangler.students.toml` | Student login and dashboard. |
| Parents | https://parents.quraniccoreofficial.workers.dev | `wrangler.parents.toml` | Parent login and dashboard. |
| Teachers | https://teachers.quraniccoreofficial.workers.dev | `wrangler.teachers.toml` | Teacher login and dashboard. |

Rules enforced on the server, not only in the page: the main site answers only the public form and content APIs (everything else returns 404); each portal accepts only its own role (a student who logs in on the admin site is refused and told where to go); a session cookie belongs to one site only.

Form requests from the main website are stored in the same database, so they appear in the admin portal under Admissions, Free trials and Level tests.

## What the site does
- Courses: Qaida, Nazra Quran, Hifz Revision (only for students who already memorised the Quran) and Basic Arabic Language. Tajweed is taught inside the courses. Online only, one-to-one or group, children and adults, male teachers at present.
- Languages: English, Urdu, Arabic on every page (switcher, same URL, no hreflang).
- Admission requests are reviewed by the admin and never approved automatically. Approval creates the student (and parent) account, generates a unique random password for each, and emails it with the correct portal address. The person must choose their own password at the first login.
- Free trial: website form (recorded in the admin) plus the existing Calendly page and WhatsApp.
- Free level test (5 areas, 25 questions). The student sees only the total score and the recommended level; the teacher/admin reviews and confirms.
- Student dashboard, parent dashboard (own children only), teacher dashboard and admin dashboard (admissions, trials, students, parents, teachers, courses, schedules, attendance, reports, fees, payments, teacher requests, messages, homework, learning materials, account passwords, content, settings, audit log).
- Choosing a teacher: after approval a student (or parent) can read about the available teachers, message them inside the portal, and send a request for one teacher. The admin approves it, or assigns a different teacher. From that moment the student sees and can message only the assigned teacher; other teachers can no longer message that student.
- Teachers are created by the admin (Teachers → Teacher login: email and password). A teacher sees only the students assigned to them, marks attendance, schedules classes, writes and publishes monthly reports, keeps private notes, gives and checks homework, replies to messages and reviews level tests. Teachers do not see fees.
- Learning materials: the admin adds links or PDF files (up to 2 MB). Students, parents and teachers can open or download them.
- Fees: monthly, paid by bank transfer only. No bank details are shown anywhere on the site; the academy gives them privately. The admin records payments and marks Paid / Pending / Overdue.
- Email notifications only (Resend). There is no WhatsApp automation. Contact is the floating WhatsApp button; there is no public contact form.
- No analytics, no Search Console, no free-resources section.

## Deploy (five Workers)
1. Install Wrangler and log in: `npm i -g wrangler && wrangler login`. Your workers.dev subdomain must be `quraniccoreofficial` (Workers & Pages → Account details).
2. Create the database once: `wrangler d1 create qc-db`, then put its id into all five config files: `sh tools/set-db-id.sh <database_id>`.
3. Apply the schema and seed data: `wrangler d1 migrations apply qc-db --remote -c wrangler.admin.toml` (it applies `0001_init.sql` and `0002_portals.sql`; existing data is kept, 0002 only adds).
4. Secrets (repeat for each of the five configs, or paste them in the Cloudflare dashboard for each Worker): `wrangler secret put RESEND_API_KEY -c wrangler.admin.toml` and `wrangler secret put SETUP_TOKEN -c wrangler.admin.toml`. `SETUP_TOKEN` is needed only on the admin Worker. Optional variables: `FROM_EMAIL` (a sender verified in Resend) and `TO_EMAIL` (defaults to quraniccore.official@gmail.com). Only the Workers that send mail need `RESEND_API_KEY`: all five do (forms on qc, passwords and messages on the portals).
5. Build and deploy everything: `SITE_URL=https://qc.quraniccoreofficial.workers.dev npm run deploy:all`. Or deploy one site: `npm run deploy:admin`, `deploy:students`, `deploy:parents`, `deploy:teachers`, `deploy:qc`. The admin Worker runs the daily cron (03:00 UTC): class reminders, overdue fees, fee reminders on the 5th and 15th.
6. Deploying from GitHub: in Cloudflare create five Workers with Workers Builds connected to this repository. Use the build command `npm run build` and the deploy command `npx wrangler deploy -c wrangler.admin.toml` (use the matching file for each site). The Worker name must match the `name` in that file.
7. If you use different addresses, change `SITE_URL` (main site) in the configs, or set `URL_ADMIN`, `URL_STUDENTS`, `URL_PARENTS`, `URL_TEACHERS` as variables. Emails use these to link people to the right portal. The four portal links in the main site menu are in `quranic-core.html` (`PORTALS`).

### How the administrator logs in
1. Open https://admin.quraniccoreofficial.workers.dev. It goes to the login page.
2. The very first time, no administrator exists, so the page also shows **First-time setup**. Enter the `SETUP_TOKEN` you saved in Cloudflare, your name, the administrator email and a password (at least 10 characters, letters and numbers, not containing your email name). Press Create administrator. The form disappears once an administrator exists, and you can then remove the `SETUP_TOKEN` secret.
3. Log in with that email and password. You land on the admin portal. If you forget the password, use "Forgot password" on the same page; the reset link goes to your email.
4. (Alternative to step 2) the same can be done with `curl -X POST https://admin.quraniccoreofficial.workers.dev/api/setup -H "content-type: application/json" -H "x-requested-with: qc" -H "x-setup-token: <SETUP_TOKEN>" -d '{"name":"…","email":"…","password":"…"}'`.

### How student, parent and teacher accounts are created
- **Student or parent:** the family applies on the main website. In the admin portal (Admissions) you approve the request. The system creates the accounts, generates a unique password for each, emails it with the portal address, and also shows it to you once on screen (in case the email does not arrive). They must change it at first login. You can create or change logins at any time under Students (Student login / Parent login) or Parents and accounts.
- **Teacher:** Teachers → Teacher login. Type an email and password, or tick "Generate a random password and email it to the teacher".
- **Which password was given to whom:** Passwords are stored only as a one-way hash, so nobody can read them, including the administrator. People → **Account passwords** lists every account with its creation date, when its password was generated and emailed, whether the user has chosen their own, and the last login. "New password" creates a fresh random password, signs the user out, emails it and shows it once.

If the email key is missing, nothing is sent; each attempt is recorded in the email log as "skipped" so nothing fails silently.

## Content you manage
- In the admin: students, parents, teachers (including photos), courses, schedules, attendance, reports, fees, payments, banners, social links (slug `social`), default theme (slug `theme`), extra Arabic names and duas, and wording overrides for Urdu/Arabic.
- In the repository: `content/policies.json` (12 policies; Privacy is in `quranic-core.html`), `content/arabic/names.json` (100 names), `content/duas.json`, `content/blog/*.json`, `content/level-test.json`. Edit, then run `node build.mjs`.

## Tests
`node tests/api-test.mjs`, `node tests/portals-test.mjs` (teachers, assignment, messaging lock, homework, materials, per-portal rules), `node tests/worker-hosts-test.mjs` (what each of the five sites serves), `node tests/seo-test.mjs`, and the Playwright suites `python3 tests/{features,browser,language,form-and-hash,portal,admin-portal,portals-browser}-test.py` and `python3 tests/portal-lang-test.py ur|ar`. The portal and API tests use `tests/e2e-server.mjs` with a mocked mail sender, not live Cloudflare or Resend.

## Policies
All policies are drafts written in plain language and are marked noindex until the academy sets `reviewed: true` for a page in `content/policies.json`. They contain no invented legal details and need legal review before being relied on.

## Dashboards and public content (latest)
- Student and parent dashboards now use the same sidebar layout as the admin and teacher portals (grouped menu, top bar, phone menu).
- Articles written in Admin > Blog articles appear on the public blog list and open at `/blog/post/?s=<slug>` (not indexed by search engines). Policy texts written in Admin > Policies replace the built-in text of the policy with the same slug. Both support the optional Urdu and Arabic fields.
- Extra test: `python3 tests/public-content-test.py` (needs `node tests/e2e-server.mjs 8791` running).
