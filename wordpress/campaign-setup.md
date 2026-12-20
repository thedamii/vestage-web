# Vestage campaign playbook

A campaign is a published WordPress Campaign post. Next renders one reusable template at `/campaigns/{slug}`. Advertisements, email newsletters, QR codes and social posts can link directly to it. It has no dedicated homepage button. Published pages may appear in search engines and the sitemap.

## Set up once

1. Use the deployment checklist in [marketing-release.md](marketing-release.md). Keep the existing Campaign post type, its public REST base `campaigns` and the ACF hero fields `hero_headline` and `hero_summary`. Confirm Show in REST API on the hero group.
2. In ACF → Tools → Import Field Groups, import `campaign-landing.json` only if its original group is missing. Import `campaign-promo.json` for the new sections. Leave existing groups with matching keys in place.
3. Activate Groundhogg, Vestage Contact for Groundhogg 2.4.0 and Vestage Campaign Enquiries 1.2.0. The server and WordPress use the same existing VESTAGE_LEAD_KEY. Never paste this key into JavaScript, ACF, query parameters or campaign links.

## Create and duplicate

1. Go to Campaigns → All Campaigns. Hover over December Inspection and click **Duplicate as draft**. Alternatively create a new campaign. Use an account permitted to edit and create campaigns.
2. Give the copy a new title and unique slug such as `inspection-weekend`. Check the generated permalink before publishing. The CMS permalink is for identifying the slug. Share the front-end URL.
3. Edit the headline, supporting copy, estate name, hero photo, button label and destination. Enter the published estate slug alone, for example `amber-hills`. Use one highlight per line.
4. In **Promo landing sections**, enter introductory copy. Each of three alternating sections has an eyebrow, heading, copy, image, link label and destination. Remove all its text and image to omit a section. A blank button destination scrolls to the campaign form. Keep at least one CTA pointing to `#enquiry` to capture leads in this campaign. An external CTA takes the visitor elsewhere. To send visitors to the standard inspection request instead, use `/contact?estate=amber-hills&type=inspection#enquiry`. That submission appears in Form Entries.
5. Review the form title, description, input labels, notice, button, receipt text and estate link. Edit Search and sharing separately for the new campaign. The duplicator copies hero and campaign fields including image references. It does not copy entries, subscribers, page identity or SEO overrides.
6. Publish and open `https://preview.vestagelimited.com/campaigns/inspection-weekend`. Published pages are public. Use a staging CMS for private experiments.

## End-to-end acceptance test

Use a controlled inbox. Check existing Groundhogg tag automations before testing because the live CRM can trigger them.

1. Open `https://preview.vestagelimited.com/campaigns/december-inspection?utm_source=instagram&utm_medium=paid_social&utm_campaign=december_inspection&utm_content=photo_a` after deploying. Check the hero, image crops, buttons, all populated sections and linked estate on a phone and a desktop.
2. Try submitting without a valid email. No new entry should appear. Enter your own name and email and a unique test message. Submit once. The success message means the plugin stored the enquiry.
3. Open **Campaigns → Enquiries**. Check the campaign, message, source, UTC timestamp and sync status. Select the campaign slug to filter. The dashboard groups by WordPress campaign ID, so changing a slug does not merge two campaigns.
4. Find the address in **Groundhogg → Contacts**. Check the note and tags `Campaign lead` and `Campaign: december-inspection`. Enquiring does not opt a contact into the newsletter. Staff notifications configured under Form Entries apply to Contact Us, not campaigns. Configure campaign-specific notifications in Groundhogg if desired.
5. Repeat with the copy using the same address and a different message. Expect two separate rows and notes on one CRM contact. A new entry is created on submission, never on page duplication. An existing subscriber should retain their preferences.
6. A failed CRM sync leaves the saved entry in WordPress. Check the contact's notes, restore CRM connectivity, then use **Retry sync**. A stalled sending claim can be retried after ten minutes. Legacy entries have no automatic backfill.
7. Check **Form Entries → Lead reporting**. Verify that each campaign appears separately. Archive the test post by reverting it to draft when done. A draft should stop resolving after invalidation.

For conversion events check **Analytics preferences → Allow**, then the configured analytics provider. A click alone should never register a saved lead.
