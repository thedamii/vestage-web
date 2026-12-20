# Form Entries and Groundhogg

1. Back up the WordPress database. In **Plugins → Add Plugin → Upload Plugin**, upload `vestage-groundhogg.zip`. If prompted, choose **Replace current with uploaded**. Verify that **Vestage Contact for Groundhogg** version 2.3.0 is active. Keep Groundhogg active for automatic sync.
2. Keep the existing matching private `VESTAGE_LEAD_KEY` in wp-config.php and the Node app and keep `WORDPRESS_URL=https://cms.vestagelimited.com`. No new key or ACF import is needed. The first WordPress request after activation or upgrade creates the site's prefixed `vestage_contact_entries` table. The WordPress database user needs permission to create it.
3. Deploy the updated Next.js bundle as described in [the release guide](release-entries.md).
4. Send a test at /contact#enquiry. Open **WordPress Admin → Form Entries** with an administrator account. Select an enquiry row to see the full message, call the visitor or reply by email. Check that the row says **Synced**, then confirm the note in **Groundhogg → Contacts**. After 30 seconds send another message with the same email. Expect two entries and two notes on one contact. The connector keeps existing consent settings and populated phone numbers.
5. Search by name, email, phone, estate or message. Filter by estate and sync status. The summary cards reflect the current filters. **Export CSV** includes every matching page. Protect exports and backups because they include personal information. Phone numbers beginning with + are prefixed with an apostrophe for spreadsheet safety.

New Contact Us enquiries are saved before Groundhogg sync. If Groundhogg is unavailable, the visitor still receives confirmation once WordPress saves the entry. Restore Groundhogg, filter for **failed** and choose **Retry sync** for each entry. A submission interrupted while sending can be retried after ten minutes. Check the contact's notes first in case the sync was interrupted after note creation. A synced row cannot be retried. The optional `vestage_contact_received` hook runs after a successful sync.

Entries are retained in WordPress until removed by a database administrator. Existing Groundhogg notes are not backfilled. Campaign submissions still appear under **Campaigns → Enquiries**.

## Email notifications in version 2.1.0

For an existing installation, replace the connector ZIP only. Keep the current Node application, Groundhogg and lead key. No new ACF fields are required.

1. Sign in as an administrator and open **Form Entries → Email Notifications**.
2. Check **Send the full enquiry to staff**. Confirm or change the primary address (initially info@vestagelimited.com). Add any other authorised recipients separated by commas or line breaks. Each receives the complete enquiry in a separate email. Staff replies go to the visitor.
3. Set the staff subject. Optionally enable the separate visitor receipt. Replies to receipts go to the primary address. Both switches start off and work independently.
4. Save changes. Test with a new enquiry using your own email address. Check the staff inbox, the visitor inbox if enabled, and the Reply-To addresses.

The connector uses WP-Cron and wp_mail with the site's configured sender. Allow a cron run for delivery. If messages are missing, check WP-Cron, the mail provider or SMTP logs, spam folders and the PHP error log for the enquiry number. A saved entry or synced Groundhogg note does not confirm email delivery. Existing entries and CRM retries do not trigger mail.

## Newsletter in version 2.2.0

Update the connector first, then deploy the matching Next.js build and restart the Node application. Keep Groundhogg active and retain the working VESTAGE_LEAD_KEY on both servers. WordPress must be able to send email and accept public requests to wp-admin/admin-post.php. Newsletter confirmation mail operates independently of the staff and visitor Contact form notification settings.

Submit a new address you control through the homepage newsletter form. Check the inbox and spam folder. Click Review subscription and then Confirm subscription within 24 hours. A link preview alone cannot confirm. Repeated requests for the same address are throttled for five minutes. A pending request is stored temporarily in WordPress. Confirmed contacts appear in Groundhogg → Contacts with the Vestage Newsletter tag. Existing contact names and weekly or monthly preferences are retained. Suppressed addresses are never automatically resubscribed. Form Entries remains for Contact Us submissions.

Use the Vestage Newsletter tag and Groundhogg marketing eligibility filters for newsletter sends. Include an unsubscribe link in each campaign. This update does not schedule or send a newsletter broadcast.

## Troubleshooting newsletter sign-up

The browser posts to /api/newsletter. The Node application forwards the request to the CMS with the server key. The Node log entry starting with [newsletter] identifies the failing step without logging the submitted name, email or key.

- HTTP 401 or 403 means check the private key in both environments and Authorization header forwarding.
- HTTP 404 means check the connector is active and the site URL is correct.
- newsletter_crm_unavailable means check Groundhogg activation.
- newsletter_storage_failed means WordPress could not store the pending confirmation.
- newsletter_mail_failed means wp_mail failed. Check the WordPress SMTP configuration and sender.
- A network error indicates a connection, DNS, certificate or timeout problem between Next.js and the CMS.
