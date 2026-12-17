# Legal pages — completion notes

Updated: 17 December 2026.

The customer confirmed that business details will be supplied later. The three public documents are therefore marked as review drafts, with visible fields where business facts remain unconfirmed. They describe the current website rather than assuming a company jurisdiction or importing an unrelated e-commerce policy.

## Details the customer needs to complete

- Legal operator name, company/sole-trader status and applicable registration information.
- Business address, country of establishment and working contact/privacy email.
- Actual hosting choice from the confirmed infrastructure (DigitalOcean / Hetzner, Ploi, Cloudflare, or Hostinger), email delivery provider, processing countries, relevant international-transfer arrangements and any other recipients.
- Actual enquiry retention, hosting-log retention, mailbox archives and backup/deletion schedules.
- Intended customer markets, whether consumer engagements are offered, and any mandatory local information or dispute arrangements.
- Any project terms the business actually adopts: scope, approvals, fees, payment dates, cancellation, rights in commissioned work and responsibility.

The country, court, actual hosting region, email provider and fixed retention periods have been left for confirmation. The customer confirmed DigitalOcean and Hetzner servers, Ploi for management and deployment, Cloudflare for DNS/CDN/SSL and protection, and Hostinger shared hosting for selected projects; that description is stored in `SITE.hosting.description`. The documents do not claim that a particular country's law applies or that the site is fully compliant.

## Confirmed from the current project

- The contact form submits name, email, service and message to the website's PHP handler. It includes a hidden spam-check field and validates input.
- The handler reads the recipient directly from `SITE.email` in `config/config.js` and supports PHP mail, authenticated SMTP over TLS, or the Resend HTTPS API; it does not create an enquiry database. Acceptance for mail delivery is not proof of receipt.
- The configured email is currently `studio@loudsignal.example`. The handler rejects this placeholder, so the customer must replace it and configure real mail delivery before relying on the form or publishing privacy contact details.
- The frontend does not write contact-form content to browser storage. A failed submission does not reset the form.
- The only built-in persistent browser-storage item is `loud-policy`, written as `1` when the user selects **Got it**. It has no application-defined expiry.
- The built-in source does not load analytics tags, Meta Pixel, advertising trackers or third-party social embeds. Fonts, brand icons and campaign images are served locally. The deployed host must still be checked for additional security or platform features.
- Service prices are starting fees in USD; media spend is separate. There is no checkout or payment collection in this website.

## Source references

Reviewed on 17 December 2026:

- [EDPB — individuals' rights and privacy information](https://www.edpb.europa.eu/sme/be-compliant/respect-individuals-rights_en)
- [IMY — data subjects' rights](https://www.imy.se/en/organisations/data-protection/this-applies-accordning-to-gdpr/the-data-subjects-rights/)
- [EDPB — international data transfers](https://www.edpb.europa.eu/sme/be-compliant/international-data-transfers_en)
- [PTS — cookies and device storage](https://www.pts.se/internet-och-telefoni/kakor-cookies)
- [European Commission — legal grounds for processing](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/legal-grounds-processing-data_en)

These are reference materials for the drafting, not a basis for assuming the customer's jurisdiction.

## Before publication

Set the shared trading name, email and address in `config/config.js`; they populate the footer and relevant legal-page fields. Complete the other marked business facts in `privacy.html`, `terms.html` and `cookies.html`; confirm that operational settings match the statements; update the revision date if necessary; then remove the “Business details pending” notice. Any optional tracking added later needs a fresh inventory and, where required, a real consent mechanism. The current **Got it** button is an acknowledgement, not permission for new analytics or advertising.


## Site configuration and email deployment

Edit the existing `config/config.js`. Keep the `window.SITE = { ... };` wrapper and strict JSON inside it: double-quoted keys and strings, no comments, trailing commas, functions or JavaScript expressions. PHP parses this same object without executing JavaScript.

- `email`: the single recipient address, used by PHP and displayed throughout the site. Replace `studio@loudsignal.example` with the real mailbox. Changing it needs no PHP edits once delivery is configured.
- `name`, `address`, `logo`, `tabTitle`, `footer`, `disclaimer`: shared branding, browser title/favicon and footer; name, address and email also populate relevant legal-page fields. An empty address leaves the business-address completion notice in place.
- `links`: navigation, content links, legal links, mobile menu and form privacy link. Links to legal-page sections retain their section fragment when the page path changes.
- `hosting.description`: the confirmed infrastructure description on the privacy and cookie pages. Replace it with the actual deployment details when known.
- `collaboration`: the contact heading and introductory text.
- `form.endpoint`, `services`, `submitLabel`, `sendingLabel`, `success`, `error`, `subject`: form endpoint, service choices, button/status text and server-side email subject. Use a same-origin PHP endpoint. The recipient and subject are never accepted from form fields.
- `plans`, `reviews`: pricing cards and reviews on the home page. Configured text is rendered as text, not executable HTML.

The site needs a web server that executes PHP (PHP 8.2+ recommended). Static-only hosting cannot execute `contact.php`. The site files must retain the existing relative paths; no framework, Composer packages, new configuration files or database are required.

### Server-only email settings

Set these in the PHP process environment (including the PHP-FPM pool / hosting control panel), or edit the `$deliveryDefaults` array at the top of the existing `contact.php`. Environment variables take precedence. A shell variable or a Ploi `.env` file alone does not ensure PHP-FPM sees that value; this handler does not load an `.env` file. Never put passwords or API keys in the public `config/config.js`.

| Setting | Meaning |
| --- | --- |
| `CONTACT_MAIL_TRANSPORT` | `auto` (default), `mail`, `smtp` or `resend`. Auto uses a configured Resend key, otherwise a configured SMTP host, otherwise local PHP mail. It never silently falls back after a delivery failure. |
| `CONTACT_MAIL_FROM` | A real sender address authorised by the mail provider, normally on the website's verified domain. Required for SMTP/API. This is separate from the recipient in `SITE.email`, which can be a mailbox on any supported email domain. |
| `CONTACT_SMTP_HOST` | SMTP provider hostname. |
| `CONTACT_SMTP_PORT` | Provider port, default `587`; use `465` for implicit TLS, or another port explicitly supported by the provider and host. |
| `CONTACT_SMTP_SECURITY` | `tls` for STARTTLS, `ssl` for implicit TLS. Certificate verification is always enabled; unencrypted authentication is not supported. |
| `CONTACT_SMTP_USERNAME`, `CONTACT_SMTP_PASSWORD` | SMTP credentials. LOGIN and PLAIN authentication are supported, only inside TLS. |
| `CONTACT_RESEND_API_KEY` | Resend API key for HTTPS delivery over port 443. PHP cURL, a working CA certificate store and a verified sender/domain are required. |

For **DigitalOcean**, use the HTTPS transport when standard SMTP is blocked. Configure `CONTACT_MAIL_TRANSPORT=resend`, `CONTACT_MAIL_FROM` with a verified sender, and `CONTACT_RESEND_API_KEY`. DigitalOcean documents default blocks on outbound SMTP ports 25, 465 and 587. A different SMTP port is usable only if the chosen email provider supports it and the server permits it.

For **Hetzner/Ploi or Hostinger**, authenticated SMTP is available when the server/account allows outbound connections to the chosen provider. Set transport `smtp`, sender, host, port, encryption and credentials. SMTP needs PHP OpenSSL and a valid CA certificate store. Alternatively use the same HTTPS transport. Local `mail` is suitable only when the host already supplies a correctly configured outgoing mail service. With no explicit sender, local mail uses `SITE.email` as From; this only works if that sender is authorised by the hosting mail service. Set a verified `CONTACT_MAIL_FROM` before using an external recipient such as Gmail.

Configure SPF/DKIM and the provider's domain verification as instructed by the actual mail provider. A valid recipient alone cannot configure a mail server or guarantee inbox delivery. A successful response means the selected service accepted the message; final receipt and spam placement must be checked with the real mailbox.

### Cloudflare and deployment verification

- Keep `contact.php` uncached and allow same-origin POST requests to it. Its responses send `Cache-Control: no-store`; do not override this with a cache-everything rule.
- Purge any cached `config/config.js` and affected HTML after changing configuration; avoid a long cache lifetime for this editable configuration file.
- In a browser, submit a real brief after replacing the placeholder email and configuring delivery. Check the recipient mailbox and spam folder, the configured subject, Unicode text and Reply-To. Reply should go to the visitor, while From remains the verified sender.
- Check the PHP/server error log on failure. The handler logs operational errors without submitted briefs, credentials or provider response bodies; the visitor sees a generic delivery error and keeps the entered form values.
- Actual credentials and deployment access were not supplied, so acceptance by the real provider and final receipt require the deployment check above.

Delivery references reviewed on 17 December 2026:

- [PHP mail: acceptance does not guarantee delivery](https://www.php.net/manual/en/function.mail.php)
- [DigitalOcean: default SMTP port blocks](https://docs.digitalocean.com/support/why-is-smtp-blocked/)
- [Resend: HTTPS send-email API](https://resend.com/docs/api-reference/emails/send-email)
- [Cloudflare: supported proxy network ports](https://developers.cloudflare.com/fundamentals/reference/network-ports/)


### Local validation completed

- PHP syntax, JavaScript syntax and diff whitespace checks passed.
- DOM checks loaded all seven pages with both the original configuration and replacement values, covering shared branding/contact details, legal text, navigation and section fragments, plans, reviews and the form settings.
- Form checks covered picker selection, busy state, duplicate-submit prevention, success/reset, network/JSON/abort/server errors, preservation of entered values and timeout cleanup.
- 57 PHP scenarios covered configuration changes, recipient/subject tampering, malformed input, request origin and size, Unicode/MIME header limits, local-mail failure, SMTP LOGIN/PLAIN and STARTTLS/implicit-TLS protocol paths, TLS-required settings, provider rejection and HTTPS payloads. Mail/network calls were intercepted in this test harness; it did not send real mail or certify a live provider's TLS setup.
- Local HTTP checks confirmed all seven pages and the configuration are served, GET is rejected with JSON/405, and six POST error scenarios return the expected JSON status and no-store headers.

No new project files or test dependencies were added. Existing CSS changes were left as found.
