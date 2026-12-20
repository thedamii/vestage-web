# Estate preview release

## Safe rollout

1. Back up the WordPress database, the installed Vestage Estates Manager and the existing preview application directory. Keep the current Node version, application environment variables and existing public uploads.
2. In WordPress go to Plugins → Add Plugin → Upload Plugin. Upload vestage-estates.zip, replace the current version and check that Vestage Estates Manager 1.7.2 and Advanced Custom Fields are active. The manager registers fields automatically against the actual Estates page ID. For a complete ACF refresh, back up existing field groups and import vestage-estates-full-1.7.json once via ACF → Tools. Do not delete the old groups or import the smaller files too. Verify that the portfolio group targets Estates and the seven listing groups target children of Estates. The supplied rules assume page ID 315. Shared SEO fields are registered separately by the plugin.
3. Under Dashboard → Vestage Company, enter 2349035278508 for WhatsApp. The app also defaults to this number. WhatsApp opens without prefilled text. Test by inspecting the destination without sending anything.
4. Extract vestage-estate-release-1.7.1.zip into a separate preview application directory. Verify the hidden .next folder was extracted. Install production dependencies using the lockfile and run server.js with the existing environment. Switch preview to the new folder and restart the Node app. Keep the prior directory available to switch back. Do not merge old and new .next assets.
5. Compare desktop and mobile preview. Confirm the six estate links, image loading, status labels, contact form selections and the absence of a link on acquisition step two. Use a private window after clearing any cached preview HTML. Roll back by switching to the previous directory if needed.

## Lead reporting

Replace Vestage Contact for Groundhogg using vestage-groundhogg.zip (2.5.1). Leave the Groundhogg CRM plugin installed. For campaign totals use Vestage Campaign Enquiries 1.2.0. As a WordPress administrator open Form Entries → Lead reporting, or use the button beside Email settings. The report counts saved submissions.

## Editing an estate

Open Pages → Estates → Edit. In the estate manager choose Edit for a listing, or Add new estate. Keep the slug stable. A draft is not public. Save with Publish or Update.

- Use the WordPress title for the estate name. Set the overview with paragraph blocks or the dedicated Estate overview override.
- Enter availability, status, home types, area, location, title document and card content on that estate. An explicit card image or summary takes precedence. Clear those overrides to inherit the hero and overview. A specific sales status overrides the card status. Set an explicit status before launch.
- Under Estate summary and brochure upload a PDF to the WordPress Media Library. Use the optional short payment plan to keep the summary concise. Title uses the title document. Starting price and the full payment terms come from the existing estate fields. Missing information links to the estate enquiry form.
- Enter plot options one per line using size | price. Set price, note, deposit and payment terms separately. No numeric price is assumed when blank.
- Enter features one per line. Select a hero, plan, up to 12 photos, 6 prototypes and 3 banners. Edit captions via Media Library alt text. Enter coordinates as latitude,longitude. Set a tour URL or a direct MP4/WebM link.
- Under Estate page presentation, choose whether to disable built-in example media and features. Edit the sidebar and media labels and phone visibility. Call Agent uses Vestage General → Phone first, then the estate phone, then the shared footer phone.
- Under Plot options and feature icons, upload individual overrides matching the numbered feature lines. Blank icons use keyword matching. For any line you can also paste a media URL after a vertical bar. The numbered image takes priority.
- Review the installment badge on each listing before publishing. Hide it if the offer does not apply. Sold listings hide it automatically. Amber Hills shows 250, 400 and 500 m² when the size field is empty and presets are enabled. Enter approved prices in the sizes field. The gallery switcher only shows populated groups.
- The acquisition section inherits Home. Override its heading, copy, CTA and four steps per estate or hide it. The header and footer remain shared.

If managing ACF manually, estate-brochure-email.json adds only the two email button labels. The full 1.7 export also includes this group. Skip manual imports when the updated plugin already shows the new fields.

Allow cached pages to refresh after saving. When configured, the WordPress refresh hook invalidates the Next content cache. Without the hook a request after the cache interval can serve previous content while refreshing.

## Brochure email

Update both plugins before deploying the site. Keep the same VESTAGE_LEAD_KEY on the app and WordPress. Use Estate summary and brochure to select a PDF on a published child of Estates. The email form inherits that attachment. The Brochure email form group allows button label overrides. Without a PDF the brochure form saves a request for manual follow-up in Form Entries. Uploading a PDF later does not send it to earlier visitors.

Requests are recorded as Brochure request in Form Entries. WordPress sends the PDF through the configured mail service, using a link for files larger than 8 MB or stored remotely. Mail acceptance does not verify inbox delivery. Check failed requests in Form Entries and the mail provider logs. Media Library URLs remain public. Visitors are not subscribed to marketing by the brochure form.
