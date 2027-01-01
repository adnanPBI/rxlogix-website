# RxLogix website

A bilingual design submission. Independent of the corporate site. English and Japanese routes render to static HTML and hydrate with Preact. A small Node server handles requests, media ranges, 404s and queue processing.

## Develop

Use Node 24. Run `npm ci`, `npm run build`, `npm test` and `npm start`. Open http://127.0.0.1:4173. Changes to src or public need another build. The optional UI regression runner uses Python Playwright. Set BROWSER to a Chromium executable and run `python tests/browser.py` with the server stopped. To check a hosted submission instead, set BASE to the HTTPS origin without a trailing slash.

## Render

Use a single Node web service on the free plan. Build with `npm ci && npm run build` and start with `npm start`. Check `/healthz`. The app listens on PORT. A Blueprint is included as an alternative to direct creation. Do not apply it on top of an existing service. Manual deployment is intentional. Free storage is temporary. The submission uses fictional form entries, stores only a test reference, time, locale and product, and sends no leads. The optional analytics setting enables an in-browser event queue only. No optional tracking service is installed.

Keep LIVE_LEADS and PUBLIC_INDEX disabled for the submission. A corporate launch needs approved copy, assets, claims, native translation review, safety reporting procedures, country notices, CDN and DNS, a legacy URL map and user acceptance. Region-specific routing, partner inquiries, jobs, event registration and original studies link out to the company's public pages. Product screens and the AI decisions are illustrative. Recordings are original narrated examples, distinct from official webinars. The brand images and copy need brand-owner review before corporate use.

## Optional Salesforce connector

Do not enable live intake on a free ephemeral instance. Mount a backed-up encrypted persistent disk for one instance. Set DATA_DIR to its absolute private path and PERSISTENT_STORAGE to yes. Store SF_INSTANCE (HTTPS Salesforce origin), SF_CLIENT_ID, SF_CLIENT_SECRET, SF_ENDPOINT (approved /services/apexrest/ path) and ALERT_URL (restricted operations webhook) in service secrets. Set LIVE_LEADS to yes only after testing in a sandbox with synthetic contacts. No credentials belong in this repo.

The customer-owned Apex REST endpoint must upsert by reference, preserve existing owners and apply the indicated US, IN, JP or fallback territory. The JSON contains reference, received, product, locale, person, org, email, country, consent, domain, source, campaign, territory and preserveOwner. Respond with JSON containing the same reference only after durable success. A request is acknowledged locally once SQLite commits. A 30-second worker retries failed requests with backoff. It clears delivered contact payloads. Alerts contain only the reference. Review retention, permissions, backups, restore drills, abuse controls and operational alerting before enabling. An external monitoring service must detect unavailable instances.

## Content and provenance

The product taxonomy and examples follow the supplied project brief. Edit src/data.js and src/film.json for bilingual text. Keep the English and Japanese strings separated by a vertical bar. Prefer independent review before merging. The corporate references used for this concept are https://rxlogix.com/company/ , https://rxlogix.com/company/management-team/ , https://rxlogix.com/contact-us/ , https://rxlogix.com/careers/ , https://rxlogix.com/news/ , https://rxlogix.com/events/ , https://rxlogix.com/webinars/ and https://rxlogix.com/case-study/ . Confirm availability, dates and rights with RxLogix.

The repository software license does not convey rights to third-party marks or materials. The RxLogix logo is from https://rxlogix.com/wp-content/themes/rxlogix-theme/assets/images/home/color-logo.png and is used for brand identification. Generated illustrative imagery, synthetic narration (Piper en_US lessac medium), and sample interface graphics are included. Inter and Lucide licenses are in public/media.

## Editorial workflow

The submission includes a local editorial desk for bilingual product, domain and resource copy. It stays off the public server. Set separate random alphanumeric EDITOR_KEY and REVIEWER_KEY environment values of at least 16 characters, then run `npm run editor`. Open http://127.0.0.1:4180 with username writer or reviewer and the corresponding password in separate browser profiles. Save a draft with its supporting evidence, preview the text, submit for review and approve immediately or schedule in UTC. Keep the process running for scheduling. The reviewer can reject pending changes or restore a published version. Drafts stay in .editor and approved fields go to src/approved.json. Back up both privately. The local preview at port 4173 updates on approval. Review and commit the approved JSON and deploy the revision on Render to update the public site. For production, use separate company identities with MFA, an independent content and claims review, and controlled release automation. Never expose this local editor to the internet.

## Verification and offline viewing

After the normal build, run `node offline.mjs` to create RxLogix_Offline.html. Open it directly in a desktop browser. It embeds media, routes and interface code. Sample forms issue browser-only offline test references. External corporate links still require internet access. The hosted service uses its own server-side test receipts.

The additional Python checks use requests. Run `tests/editor.py` only in a disposable clean checkout as it writes example content. Set BASE to the public origin and run `tests/live.py` to check resources, localized links, bundle equality, 404s and synthetic request idempotency.

## Requirement audit recovery
The contest release remains test-only. Task shortcuts, responsive derivatives, sample workflow panels, URL-preserving resource filters, simulated decision evidence, and durable-within-instance test request replay are implemented. The client-side draft stores a request UUID, product, country and domain only in session storage, never names or emails; if a response is lost, retrying before or after reload uses the same identifier. Reusing an identifier for changed stored data returns HTTP 409. Test receipts still reside on temporary free-instance storage, so restart durability is not claimed.

The local claims register at `src/claims.json` is deliberately empty. `src/claims.js` admits only complete, current, approved records with a reviewer distinct from the author and an approved public evidence URL. Unit tests exercise synthetic approved, unsupported, expired and self-reviewed records; the test fixture never enters published content. The corporate claims review process, real rights and ongoing expiry/release automation still require the owner. No fabricated savings, endorsements or customer logos are shown.

Run `npm run build && npm test`, then `BROWSER=/path/to/chromium python tests/browser.py` and `BROWSER=/path/to/chromium python tests/recovery_browser.py`. The latter simulates a lost POST response, reload and exact retry with one stored test receipt, and verifies direct task links, resource filters across category navigation, localized controls, 44px mobile links, and privacy choices. No live leads are sent. The free Render service may sleep, so mobile runtime measurements on a running instance must not be reported as the full cold-start experience.

## Finding modules

Open /platform/module-finder/ or /ja/platform/module-finder/. The eight task
choices filter all 14 modules. The needs parameter accepts a comma-separated
list, for example ?needs=signals,data. Matches are deduplicated and each
demo link sets the product explicitly. These are navigation suggestions,
not approved clinical recommendations. Edit the bilingual needs list in
src/app.jsx when the product catalogue changes.

Use / or Control/Command + K outside an input to open search. Arrow keys move
through the results, Enter follows a match and Escape returns to the page.
Hero slides support horizontal swipes and arrow keys on their controls.
The site keeps manual slide changes and preserves the existing light theme,
local media, bilingual paths and test-only request policy.

With the site running, set BASE to its origin and BROWSER to a Chromium
executable. Run python tests/discovery.py with Python Playwright installed.
It checks selection, locale changes, contextual demo links, keyboard navigation,
touch events and inline validation without submitting a form.

## Resource publication

Keep resource rows in their original order for editorial revision IDs. Add the route to src/schedule.json only after review. Set status to published, with optional ISO timestamps from (inclusive) and until (exclusive). A missing record hides that route. Rebuild and redeploy at each release or withdrawal. This is a public demo repository. Never store confidential drafts here.

Event rows use an exclusive local cutoff with UTC offset at index 9. Replace date-only end-of-day assumptions with organizer-confirmed closing times when available. Open browser tabs update event lists and registration labels every 15 seconds. Regenerate static HTML after an event for visitors without JavaScript.

## Release QA and new editorial controls

Select Webinars / Create or revise a session in the local editor. Use a stable slug, bilingual name, speaker, UTC dates, product, domain, evidence and official registration link. Save, review the preview, submit and have the reviewer approve. Reuse the slug for revisions. Restore republishes a previous revision. Test replay is limited to the illustrative PV Signal recording. Leave replay empty for other sessions until an approved recording is integrated. Verify official registration and cutoff times before publishing.

Product tours are 72-second silent guided examples with six timed text panels and a transcript. They use synthetic data. Profiles use initials and links to the corporate biography pages. Set the fourth element of a profile or job to false to withdraw it on the next build. Verify all external destinations, permissions, roles and availability before corporate publication.

The partner test form is enabled only in preview mode. It records a topic code, language, receipt and time in the separate partner_tests table. It cannot contact a partner representative. The preview database is ephemeral. Keep it out of production.

Run tests/release.py and tests/coverage.py with Python Playwright, BROWSER and AXE as in the other browser checks. Run tests/editor.py on a disposable clean checkout with Python requests. Run tests/inventory.py to generate the internal migration inventory. For full 4G coverage set ALL_ROUTES=1 and run tests/performance.py. Optional parallel runs use distinct zero-based PERF_WORKER values and one shared PERF_WORKERS count. Use tests/live.py only against an authorized test instance. For a release outage pause changes, check the last known good deploy in Render, roll back, verify health and key paths, preserve any queued records and notify the assigned service owner before reopening live intake.

### Follow-up release: evidence and routing controls
The demo now includes distinct fictional domain scenarios, market inquiry context, a separate contact-purpose directory and synthetic territory receipts. No approved regional entitlements or real delivery are implied. Optional attribution is server-gated by the analytics choice. The demo's local analytics choice expires after 180 days; client Privacy must confirm actual policy before production. No consent choice, campaign value or test reference is a marketing authorization.

A build-time public evidence projection emits only current approved public claim fields; keep draft/approval records and non-public evidence outside the public repository. The public registry remains empty until authorized. No client claim or testimonial was newly approved. Exact legacy redirects are opt-in through the approved inventory in `src/redirects.json`: only reviewed existing local target routes, no chains or externally inferred aliases. The generated server-only manifest is recreated by the build.

Run `npm ci && npm run build && npm test`, then the isolated `tests/followup.py`, route inventory and accessibility/browser checks. See `tests/acceptance-42.md` for the separation of demonstrator evidence, human comprehension, physical device, corporate and 24-hour acceptance gates. Preserve LIVE_LEADS=no and PUBLIC_INDEX=no on the contest deployment. Do not send actual leads, patient data, approvals or restricted source material.

## Publication and restoration

The editor remains bound to loopback on a private host. Keep the editor, review history and secrets outside the public service. Supply separate writer and reviewer credentials and use the Evidence form to record the scope, baseline, source, method, rights and UTC expiry. Published fields are projected into the public build. The local review register lives in the private editorial directory. Use fictional data in disposable tests. Keep confidential assets outside Git.

Approved edits on a shared checkout rebuild in a staging directory. The server refreshes its cache after the manifest changes. On a running service scheduled resource releases, withdrawals and evidence expiries trigger regeneration. A request at an expiry waits up to eight seconds before a retryable error. Public hosting and the private editor do not share storage. Transfer only cleared inputs through the release process. The demonstration has no authorized corporate metrics. The catalog, example tours and sample replay need client review.

Run the private scheduled snapshot worker with BACKUP_DIR pointing to a protected volume outside the checkout, BACKUP_ALERT_URL set to an approved HTTPS monitoring receiver and the command node snapshot.mjs daily. The first snapshot runs immediately. Use node snapshot.mjs once for an individual job. Run node snapshot.mjs restore SOURCE NEW_DIRECTORY on a trusted archive. Restore checks every file. Test the restored built preview in isolation with LIVE_LEADS=no. Reinstall dependencies from the lockfile before rebuilding. The snapshot covers website code, public data, generated pages, media and form configuration. Back up private editorial records, encrypted databases and deployment secrets separately through the approved IT system. Rotation, off-site storage and real recipient verification remain operator responsibilities.

Run tests/boundary.py with BROWSER set to Chromium for a disposable end-of-registration and resource withdrawal test. Run tests/editor.py only in a clean disposable checkout. Use tests/presentation.py for desktop and mobile captures. No customer inquiries are sent by those tests.

The private desk requires both Basic credentials and an authenticator. Use separate random 20-byte secrets, each encoded as 32 Base32 characters, for EDITOR_TOTP and REVIEWER_TOTP. Enroll the assigned user privately for each role with a 30-second, six-digit TOTP. Never paste keys into this repository. The local desk refuses missing or shared factors, checks one-time use within the running process and expires role sessions after 15 minutes. Keep it on 127.0.0.1 only. Company identity integration and monitoring still require the operator.

## Product media, events and partner routing

After a build, run python tests/render_tours.py to refresh the 14 illustrative MP4s from the catalog, then rebuild to regenerate their captions. The visual examples use English titles and support both languages through captions, transcripts and step mode. They carry no customer records. For a webinar, only use previously cleared public files named public/media/replay-SLUG.mp4, replay-SLUG0.vtt and replay-SLUG1.vtt. The editor requires both transcript languages for custom recordings. Public assets are accessible by URL before a session ends. Stage embargoed material separately and publish only after clearance. Tokyo uses midnight after the published date until the organizer supplies its actual close.

On the private test host with the same DATA_DIR, run node partner-queue.mjs implementation (or technology or services). To acknowledge append the returned reference. This is a local test inbox only. No corporate partner email, demo or CRM job is generated.

## Migration and release checks

Run python tests/migration.py page-sitemap.xml post-sitemap.xml category-sitemap.xml against saved public sitemap files. An optional STATS variable points to a private path,backlinks,visits CSV. Keep output private. Unmatched pages must remain on their original hosting. No retirement is inferred from missing traffic. The preview aliases apply only when both indexing and live leads are off. Before cutover, obtain written approval, enter reviewed mappings in src/redirects.json, and repeat the inventory with production flags in staging. Test slash variants separately.

Run python tests/acceptance.py with BROWSER set to a Playwright-compatible executable. This checks accessible names and errors at half the viewport and twice the pixel density. Also test actual browser zoom, screen reader speech, desktop browsers and physical iOS and Android devices. The operations test exercises the daily callback, boots a restored staging server and uses a mock incident sink. Verify a real alert with IT and confirm the protected storage schedule before relying on it.
