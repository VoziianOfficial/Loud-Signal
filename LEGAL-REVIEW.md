# Legal pages — completion notes

Updated: 17 December 2026.

The customer confirmed that business details will be supplied later. The three public documents are therefore marked as review drafts, with visible fields where business facts remain unconfirmed. They describe the current website rather than assuming a company jurisdiction or importing an unrelated e-commerce policy.

## Details the customer needs to complete

- Legal operator name, company/sole-trader status and applicable registration information.
- Business address, country of establishment and working contact/privacy email.
- Hosting and email providers, processing countries, relevant international-transfer arrangements and any other recipients.
- Actual enquiry retention, hosting-log retention, mailbox archives and backup/deletion schedules.
- Intended customer markets, whether consumer engagements are offered, and any mandatory local information or dispute arrangements.
- Any project terms the business actually adopts: scope, approvals, fees, payment dates, cancellation, rights in commissioned work and responsibility.

The country, court, provider names and fixed retention periods have deliberately been left for confirmation. The documents do not claim that a particular country's law applies or that the site is fully compliant.

## Confirmed from the current project

- The contact form submits name, email, service and message to the website's PHP handler. It includes a hidden spam-check field and validates input.
- The handler uses the configured studio mailbox and PHP mail; it does not create an enquiry database. Acceptance for mail delivery is not proof of receipt.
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

Complete the marked business facts in `privacy.html`, `terms.html` and `cookies.html`; confirm that operational settings match the statements; update the revision date if necessary; then remove the “Business details pending” notice. Any optional tracking added later needs a fresh inventory and, where required, a real consent mechanism. The current **Got it** button is an acknowledgement, not permission for new analytics or advertising.
