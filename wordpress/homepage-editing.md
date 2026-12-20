# Editing the Vestage homepage

## Import the new homepage controls

1. Sign in to the Vestage WordPress dashboard with an account that can manage ACF field groups. Open **ACF → Tools**.
2. Under **Import Field Groups**, choose **Select File** and select `wordpress/home-testimonials-figures-navigation.json` from this project. Click **Import JSON** once.
3. Open **ACF → Field Groups**. You should see **Home — Testimonials**, **Home — Figures**, and **Home — Navigation and footer**. The file adds these three groups to the ones you already imported. It defines the editor controls. You enter the content on the Home page itself.
4. Open **Pages → All Pages → Home → Edit**. The groups target the current Home page, ID **12**. On another WordPress installation, edit each group's **Location Rules**, set **Page is equal to** its Home page, and save. In each group's **Settings → Group Settings**, keep **Show in REST API** enabled.
5. Fill in a field and click **Update** or **Save** in the page editor. Reopen the Home editor to confirm the value persisted, then refresh the Next.js homepage to see it. The group editor saves field definitions and the page editor saves their values. [ACF REST visibility settings](https://www.advancedcustomfields.com/resources/wp-rest-api-integration/)

| Home page field group | What to enter |
| --- | --- |
| Testimonials | Enter a heading, optional green accent line and introduction. Each of the eight slots has a display name, role, quote and optional 1–5 rating. A name and quote publish a card. The first completed card replaces all illustrative testimonials. Two or more completed cards move in a single row. |
| Figures | For each of the three columns, enter a short value, a label and a sentence describing it. The preview values count estate cards, service areas and team profiles on the homepage. |
| Navigation and footer | Set the Browse Estates label and optional destinations for its five entries. Estate names come from **Pages → Estates → Estates — Portfolio**. Set a label and destination together for Services, Team and Blog. The Company footer column reuses the navigation links. Set the footer introduction, column headings and four Quick Links here. Enter each public social profile URL to show its icon. |
| Existing controls | Your existing fields for the Vestage wordmark, About, collection, contact and header CTA still supply those links and labels. The footer reuses the wordmark, company name, email and phone. |

Section links can point to `#about`, `#estates`, `#services`, `#team`, `#journal`, `#inspections`, `#buyer-questions` or `#visit`. A destination can also be a site path such as `/campaigns/december-inspection` or an HTTPS URL. For a link with separate label and destination fields, fill in both to override its default.

## Change the logos or hero

1. Under **ACF → Tools → Import Field Groups**, choose `wordpress/home-brand-journal.json` and click **Import JSON**. This adds **Home — Brand logos** and **Home — Journal labels and archive link** to the Home page, ID 12.
2. Under **Pages → Home → Edit → Home — Brand logos**, select a transparent PNG or WebP from the Media Library for **Green logo for light surfaces** and **White logo for dark surfaces**. Click **Update**. Each empty field uses its original client-supplied logo. The green version appears over the frosted header and in the footer. The white version appears over the hero and on campaign pages.
3. The existing **Hero image** (`hero_image`) and optional **Hero mobile image** (`hero_mobile_image`) take precedence over the generated architectural concept. Choose media, set the alt text in its Media Library entry and update Home. Clearing the desktop field restores the bundled artwork. When both fields are empty, the homepage uses the generated landscape and portrait files automatically. To manage them in the Media Library, upload `public/homepage/vestage-courtyard-at-dusk.webp` for desktop and `public/homepage/vestage-courtyard-at-dusk-mobile.webp` for mobile.

## Publish a blog article

1. In **Posts → Add New Post**, enter the article title and write the article in the block editor. To update an existing article, use **Posts → All Posts → Edit**.
2. In the **Post** settings sidebar, set a **Featured image** and enter its alt text in the Media Library. Select a **Category**, choose the post **Author** and add an **Excerpt** for the homepage teaser. The category supplies the image badge, the author supplies the byline and the article body determines the estimated reading time. WordPress generates a teaser from the body when the excerpt is empty.
3. Choose **Publish** (or **Update** for an existing post). Refresh the Vestage homepage and look immediately above the FAQ. The journal reads the three most recently published posts by publication date and skips password-protected entries. Each card opens the Vestage article at `/blog/{post-slug}`. A post without a featured image uses a labeled illustrative cover. During local development, empty slots show clearly marked preview articles. Production shows published posts only.
4. To rename the journal section, publish a WordPress **Page** with slug `journal` and give it the title you want. Subsequent changes to that page title update the section heading. Write the introduction in its first paragraph. The default heading is **Latest real estate insights**. Publishing articles only requires native WordPress Posts.
5. To change the section badge, archive button text, archive destination or article link label, use the optional **Home — Journal labels and archive link** group on **Pages → Home**. The default archive is /blog. Set any previously saved archive or Blog menu destination to /blog. See [Blog publishing and taxonomy](blog-publishing.md) for the category and tag import and an example.

## Choose an About design and edit the estate dropdown

1. Open **ACF → Tools → Import Field Groups**, select `wordpress/home-about-estate-menu.json` and click **Import JSON**. The group targets the Home page, ID 12, and includes REST API visibility.
2. Open **Pages → Home → Edit → Home — About options and estate menu**. Choose **Both designs, original first**, **Who we are only**, or **Animated About only**. Both appear until you select a single design. The existing `#about` link reaches the first visible design. The animated section also has a direct link at `#about-us` when enabled.
3. Enter the animated section’s label, heading, optional italic line and body. Select a photograph and set its alt text in the Media Library. Set the button label and destination together, then click **Update**.
4. To change a dropdown entry, edit its title, summary, image and status under **Pages → Estates → Estates — Portfolio**. Each thumbnail uses the estate image or its initials. **Home — Navigation and footer** controls the dropdown label and individual destinations. The existing collection navigation label and destination control its portfolio link. The new **Browse estates — footer note** overrides the automatic count.

The arched concept image in `public/homepage/about-courtyard.webp` was generated with built-in ImageGen using this prompt.

> Portrait 4:5 architectural editorial photograph for Vestage. Look down a sheltered walkway in a contemporary Abuja courtyard home. A sweeping sunlit ochre plaster wall curves around a solitary sculptural olive-green tropical tree, cream terrazzo underfoot, deep forest shadows, a horizontal patch of blue sky. Strong geometry and late-afternoon raking light, finely textured materials, restrained film grain, straight verticals. Compose the tree and courtyard centrally for an arched portrait crop. No people, lettering, logos or watermark.

## Hero artwork prompt

The landscape image was created with built-in ImageGen. The mobile file is a portrait crop of the same image.

> Create a widescreen 16:9 photorealistic architectural editorial photograph for Vestage’s real estate homepage. A contemporary Abuja courtyard residence at dusk, warm limestone, a fine timber screen, deep eaves, subtle warm interior light and a mature shade tree. Frame the most distinctive upper-floor facade in the upper-right third so it survives a portrait crop. Leave the left 45 percent naturally quiet and dark with shaded planting for white headlines. Keep the lower foreground simple for mobile copy. Eye-level photography, straight verticals, restrained natural colour, fine material detail. No lettering, branding, people or watermark.


## Set up the Estates page in WordPress

1. In **Pages → All Pages**, open **Estates** or choose **Add New Page**. Give it the title you want visitors to see, set its URL slug to `estates` and leave **Parent** empty. Write the portfolio introduction in the first paragraph block. Click **Publish** and confirm the page is public.
2. If you previously entered estate profiles or portfolio settings on **Home**, copy those values before reimporting the groups. Include estate images from the Media Library, statuses and button destinations. ACF imports field definitions. WordPress stores the actual field values against the page where you saved them.
3. Go to **ACF → Tools → Import Field Groups**. Import `wordpress/home-estates.json` first, then `wordpress/estates-portfolio.json`. These update the two existing groups. The first preserves the four homepage carousel controls. The second groups the portfolio settings and estate profiles into tabs.
4. Open **ACF → Field Groups → Estates — Portfolio → Settings → Location Rules**. Set **Page → is equal to → Estates** and click **Save Changes**. ACF uses a page ID for this rule. Select the actual page on your installation after importing the file. Under **Group Settings**, **Show in REST API** should be on.
5. Reopen **Pages → Estates → Edit**. Enter any values copied from Home into **Estates — Portfolio**, then click **Update**. Refresh the Vestage frontend at `/estates`. To check the connection, change an estate title and confirm it appears both on the portfolio and in the homepage carousel.

### Ongoing edits

| What you want to change | Where to edit |
| --- | --- |
| Portfolio heading and introduction | **Pages → Estates**. Edit the native page title and first paragraph. |
| Hero photograph, badge, figure labels and availability filter labels | **Pages → Estates → Estates — Portfolio → Overview**. |
| Estate name, image, description, property details, status, availability and viewing link | **Estate 1** through **Estate 5** on the same page. The portfolio, homepage carousel and Browse Estates menu reuse these entries. Set **Portfolio availability** explicitly or choose **Use the estate’s existing status** to recognise labels such as “Now selling” and “Sold out”. |
| Acquisition steps and enquiry call to action | The **Acquisition** and **Enquiry** tabs on Estates. The optional telephone button uses the site’s footer phone number. |
| Homepage carousel heading, introduction and portfolio button | **Pages → Home → Home — Estates carousel**. Set the button destination to `/estates` to open the portfolio. |

## Edit an individual estate listing

Every detail page uses the same Next.js template at `/estate-details?id=PUBLIC-ID`. The ID stays the same when you change an estate’s availability. The public listing links are available immediately with the supplied assets and preview content.

| Portfolio tab | Default public ID and child page slug | Preview status |
| --- | --- | --- |
| Estate 1 — Amber Hills Asoroko Extension | `amber-hills` | Available |
| Estate 2 — Everstead Estate II | `everstead-estate-ii` | Available |
| Estate 3 — Palm Court (illustrative) | `palm-court` | Available |
| Estate 4 — Arbour Walk (illustrative) | `arbour-walk` | Available |
| Estate 5 — The Grove (illustrative) | `the-grove` | Sold out |

1. In **ACF → Tools → Import Field Groups**, import the updated `wordpress/estates-portfolio.json`. Under **Field Groups → Estates — Portfolio → Settings → Location Rules**, select **Page → is equal to → Estates** and save. The import already targets Vestage’s published Estates page (ID 315). This updates the existing group with a fifth estate and a public ID for each tab. The existing estate field names and keys are preserved.
2. Import `wordpress/estate-listing-details.json` once. Open **Estate — Listing details → Settings → Location Rules** and set **Page Parent → is equal to → Estates**. The import targets children of page 315. Save the group if you change the parent. Both groups ship with **Show in REST API** enabled.
3. Open **Pages → Estates**. Use the matching estate tab to set its display name, short description, cover, location, sales status and availability. The portfolio, carousel, menu and listing page read the same profile. Keep the default ID to retain existing links. For a replacement estate, use a unique lowercase ID with hyphens and use it as the child page slug too. Both the card photograph and name open the detail page. A blank card button uses that same link. An explicitly configured button can open another destination.
4. For each listing, choose **Pages → Add New Page**. Give it the estate name, select **Estates** as **Parent**, and enter the exact slug from the table. Write the long description using paragraph blocks. Publish, then reopen the editor to see **Estate — Listing details**. The child page title identifies it in the dashboard. The shared listing name on the public site comes from the portfolio tab.
5. In **Estate details**, set the hero image, optional developer’s note, features (one per line), plot sizes, starting price, agent telephone and enquiry button. Enter each plot size on a separate line, optionally followed by a vertical bar and its price or description. The **Section headings** tab lets you rename the public sections.
6. Add Media Library images using **Photo gallery** and **Prototypes**. Set descriptive alt text on each attachment. The first selected image in a collection switches that collection to your WordPress selection. Use **Plans, tour and map** for a layout drawing, video link and verified decimal coordinates. Use **Banners** for promotional graphics. Sections with optional material appear once supplied. The acquisition steps are shared with **Pages → Estates → Acquisition**.
7. Click **Update**, then open the Next.js URL, for example `/estate-details?id=amber-hills`. To change a listing from available to sold out, update **Portfolio availability** on its portfolio tab. The detail badge, enquiry treatment and portfolio filters update together. The default sold-out button opens available alternatives.
8. The menu and footer automatically use each listing’s detail URL. If an existing **Home — Navigation and footer** estate destination overrides it, clear that field to use the automatic link. To set a custom destination for the fifth listing, reimport `wordpress/home-testimonials-figures-navigation.json`.

## Edit the dedicated About page

1. Under **Pages → Add New Page**, enter **About Vestage** as the title. Set the slug to `about`, leave Parent empty, and add a first paragraph introducing the company. Publish the page. Its title supplies the small label above the hero heading, and its first paragraph supplies the introduction.
2. Under **ACF → Tools → Import Field Groups**, choose `wordpress/about-page.json` and click **Import JSON**. Open **ACF → Field Groups → About — Company page → Settings → Location Rules**. Set **Page → is equal to → About Vestage**, then save. The import uses an unassigned page ID until you select your page. Keep **Show in REST API** enabled.
3. Reopen **Pages → About Vestage → Edit**. Set the hero heading and photograph, then enter the button label and destination together. Set the photograph’s alt text in the Media Library. Enter the company story and three principles, then click **Update** and refresh the frontend at `/about`.
4. The default About navigation opens `/about`. If the contractor previously entered a custom About link on Home, update its destination to `/about` to use the new page.

Reimport the updated About group for the three story photos, mission, vision, reasons introduction and closing contact panel. After importing, reselect your About page in Location Rules. The original button fields now control the company story button.


## Featured services, acquisition, newsletter and footer

Import `wordpress/home-features.json` once through **ACF → Tools → Import Field Groups**. The location targets Home (page 12). Open **Pages → Home** to edit these tabs.

- **Featured service 1–3** controls the three slides at #collection. The other services grid and ticker keep their existing fields.
- **Acquisition** controls the heading, introduction, button and four steps at #inspections. Confirm the guarantee and documents with the client before publishing.
- **Newsletter** controls the heading, summary, button and availability notice at #visit. The form requests confirmation via the Vestage Groundhogg connector v2.2.0 or later. Remove any outdated availability notice.
- **Footer** accepts a social column heading and address override. Leave the address blank to reuse Contact’s office address. The existing footer fields control social URLs, email and phone.
- **Figures** in the original field group still controls the three counters. Numeric values animate once per mount unless reduced motion is enabled.
- Previous overlay, residential collection, site inspection and closing CTA fields are retained in WordPress but no longer displayed here.
