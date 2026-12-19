# Joy Life Care Services Ltd
## Website source package — December 2026

A bespoke, mobile-responsive UK care services website in white, mild blue and navy. It uses the official logo and supplied imagery, full founder biography, original testimonials, service descriptions, contact details and linked registration records. It does not reproduce the promotional brochure's design.

## Files

| File | What it contains |
|---|---|
| index.html | All website content and accessible page structure |
| style.css | Responsive layouts, colour palette, typography and styling |
| script.js | Mobile navigation, founder biography, review carousel, review form, enquiry links and dialogs |
| assets/ | The 15 image assets supplied for the project (including updated healthcare photographs) |
| server.mjs | Optional Node.js review submission and password-protected moderation server |
| package.json | Node.js start scripts |
| .gitignore | Excludes local review data and configuration from Git |

## Quick preview (no installation)

1. Extract the **entire ZIP archive** into one folder, maintaining the file structure.
2. Open `index.html` in a current web browser.
3. Navigate using the header and footer. All six existing testimonials, the full founder biography, the service descriptions, telephone/email links, WhatsApp and social icons are available.
4. In this static mode, the review form validates feedback and prepares an email draft, rather than saving it to a shared database. The visitor must send the message manually and attach any selected photo to that email. The contact enquiry form opens a prepared email or WhatsApp message; it does not silently send messages.

Keep the HTML, CSS, JavaScript and assets folder together. Opening only the separately downloaded HTML file without the other files will not display the complete site.

## Enable the full review system (recommended)

The included server is dependency-free and requires **Node.js 22 or newer**. It stores reviews privately on disk and provides a moderator-only page, so approved reviews are visible to all site visitors.

From the extracted folder, open a terminal:

### macOS / Linux
```bash
export REVIEW_ADMIN_PASSWORD='replace-with-your-own-unique-long-password'
node server.mjs
```

### Windows PowerShell
```powershell
$env:REVIEW_ADMIN_PASSWORD = 'replace-with-your-own-unique-long-password'
node server.mjs
```

Use a unique strong password of at least 16 characters; the example is only a placeholder. Keep the actual password private, do not commit it to Git or share it with customers.

- Website: http://127.0.0.1:8080/
- Review moderation: http://127.0.0.1:8080/admin
- Administrator username: `admin`
- Administrator password: the value you set in `REVIEW_ADMIN_PASSWORD`.

Visitors can submit a name, private email, rating, service, feedback, optional town and photograph, with consent. Submitted reviews are pending by default. A moderator can approve, unpublish or permanently delete them. New approved reviews appear in the testimonial carousel. Email addresses and service selections are never returned by the public reviews API. Photographs are limited to JPG/PNG/WebP up to 2 MB; the visitor-facing form re-encodes photographs at a smaller size to remove source metadata before upload. The system does not automatically email or publish pending reviews.

Review storage defaults to `.review-data/reviews.json` (never served by the server). Use `REVIEW_DATA_DIR` to specify a separate persistent, access-restricted directory. Back up this directory securely and include backups in your data deletion procedures. The server currently supports one process, up to 500 stored records (25 MB database limit) and loads up to 100 approved reviews at a time. It uses basic per-IP throttling and atomic JSON writes, appropriate for a small deployment; use a database, robust authentication, anti-spam protection and independent security/operational review for higher traffic.

## Hosting

### Option A: static website (review email fallback)
Upload `index.html`, `style.css`, `script.js` and `assets/` to the web document root on your hosting provider. Do not upload private review data or secrets. HTTPS should be enabled.

### Option B: Node.js hosting (shared reviews and moderation)
Deploy the extracted project to a Node-compatible web host. Run `node server.mjs`, set a unique `REVIEW_ADMIN_PASSWORD` as a secret, and use persistent storage for `REVIEW_DATA_DIR`. The default bind address is 127.0.0.1; configure `HOST` and `PORT` according to your provider. For example, many managed services require `HOST=0.0.0.0` and supply `PORT` automatically. Set `PUBLIC_ORIGIN` to the exact HTTPS origin of the deployed site (such as `https://www.your-domain.example`) to check submission origins behind a reverse proxy. Enforce HTTPS at the proxy, restrict direct access to the app, secure the administrator credentials, protect data/backups, configure proxy rate limits and validate the production setup before inviting visitors. The Basic-auth moderation page is suitable only over HTTPS or local loopback. For a small UK healthcare provider, arrange appropriate data protection and IT/security review before use. There is no configured live host, external database, mail service or domain transfer in this package.

To use your existing `joylifecareservicesltd.co.uk` webmail and domain, consult the domain/hosting provider. Do not modify the MX mail records when pointing the website to a web host unless your email provider explicitly instructs you to do so.

## Registration and contact sources

- Company name: Joy Life Care Services Ltd.
- Companies House number: **13897073**; incorporated 7 February 2022; registered office: 1 Flitcroft, Thorpe Hesley, Rotherham, South Yorkshire, S61 2FL.
- Official register: https://find-and-update.company-information.service.gov.uk/company/13897073
- CQC official homecare service record: https://www.cqc.org.uk/location/1-19889666559 — registered 24 September 2024; record states the service has not been inspected yet. No CQC rating or endorsement is claimed. Check the current record before publishing and update the wording following changes.
- Primary phone / WhatsApp: +44 7939 646662.
- Additional phone: +44 7960 713644.
- Brochure phone: +44 20 3355 0284.
- Brochure email: admin@joylifecareservicesltd.co.uk.
- Website domain: joylifecareservicesltd.co.uk.
- Facebook and Instagram links use the supplied @Joylifecareservices handle. Confirm they resolve to your organisation's profiles. X usernames are limited to 15 characters, so the supplied @Joylifecareservices cannot be a direct X username. The X icon opens a search for the business; replace it with the confirmed direct profile URL in the header and footer.
  - X username guidance: https://help.x.com/en/managing-your-account/x-username-rules

The company brochure was used for the service areas and copy. The registered office is labelled as a registered office, not a care visit location.

## Before public launch

- Confirm that the provided telephone lines are active, and that the brochure email is the correct mailbox.
- Confirm the exact Facebook, Instagram and X profile URLs.
- The supplied images are kept unchanged. Obtain publication permission from the people shown in care photographs and appropriately licensed, watermark-free versions of any stock imagery before public use. Healthcare imagery is illustrative and is not identified as an actual Joy Life Care event.
- Verify the authenticity of the six supplied testimonials and obtain publication permission for the names, locations, quotes and portraits (and for the founder portrait/biography). The draft does not invent ratings for those testimonials.
- Have the company approve the services, service areas, founder information, registered office, and review privacy information. Check CQC status again before publication. Do not claim an inspection rating unless verified.
- The website's review privacy information is a short project-specific draft, not a complete UK GDPR privacy notice. Before accepting real reviews, have the company confirm its lawful basis, retention schedule, data-controller contact, data-subject rights procedures, photo consent and moderation process. Never collect sensitive clinical details through public review or general enquiry forms. Do not publish confidential client or staff information.
- Enable HTTPS, configure moderation and test the full review/photo flow. Ensure approved-content removal requests and storage limits are actively managed.
- Test all contact links and review displays after hosting and whenever a detail changes.

## Customisation

- Edit content, contact links, services, registration links and the original testimonial cards in `index.html`.
- Edit the CSS variables at the top of `style.css` to adjust the mild-blue theme or layout settings.
- Edit the EMAIL and WHATSAPP constants in `script.js` as well as links in `index.html` if contact details change.
- Replace photos only with authorised/licensed replacements using the same filenames in `assets/`.
- The customer review service operates independently of the six provided testimonial cards. Approved submissions can be moderated from /admin, while initial testimonials are maintained in the HTML.

## Development verification

The package is designed for modern browsers and includes keyboard-accessible navigation, accessible form labels, reduced-motion handling, mobile-responsive layouts and a native expandable biography. The server has explicit public-file allowlisting and excludes the private review store, with server-side validation and moderation authorization. Desktop browser preview verified the homepage, services, founder disclosure, carousel and review dialog. Automated API checks passed for static assets, invalid origin/consent rejection, photo intake, pending review privacy, moderator authentication, approval, unpublishing and deletion. HTML asset references, all 15 unique images and internal anchor links were validated. The mobile breakpoints are implemented in CSS; a full physical-device/mobile-browser and production hosting test remains outstanding. This is a source package, not a completed public deployment.
