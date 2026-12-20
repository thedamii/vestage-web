# Publishing the Vestage journal

## One-time setup

In WordPress, open **Tools → Import → WordPress**. Install the WordPress importer if prompted, choose **Run Importer**, then upload [blog-taxonomy.xml](blog-taxonomy.xml). It contains four native categories and nine native tags. Open **Posts → Categories** and **Posts → Tags** to review them. No ACF setup is needed for articles or terms.

Use categories as broad editorial sections. Choose one main category for a predictable image badge. These starter categories are peers with no parent.

| Category | Use it for |
| --- | --- |
| Buyer & Title Guides | Buying procedures, documents and title checks |
| Market Insights | Neighbourhood comparisons and market analysis |
| Estate & Development Advisory | Layouts, plot selection and building considerations |
| Estate Updates | News from an estate, project milestones and inspection announcements |

Tags connect articles across categories. The starter estate tags are **Amber Hills** and **Everstead Estate II**. Location tags are **Abuja**, **Asokoro Extension** and **Katampe Extension**. Topic tags are **Land Titles**, **Plot Sizes**, **Site Inspections** and **Payment Plans**. Reuse relevant spellings from the editor’s suggestions. Add future terms under Posts as the portfolio grows.

## Publish and verify

1. Open **Posts → Add New Post**. Write the title and body.
2. In the **Post** sidebar, select the author, add a short excerpt and set the featured image. Add descriptive alt text in the Media Library.
3. Choose the category and tags. For example, an article about inspecting Amber Hills could use **Buyer & Title Guides**, with **Amber Hills** and **Site Inspections** as tags.
4. Set visibility to **Public**, check the publication date and click **Publish**. A scheduled post appears once WordPress publishes it.
5. Refresh the homepage. Its journal shows the three latest eligible posts, ordered by publication date. Updating an older article leaves its position tied to its original publish date. In development, labelled previews can fill unused slots.
6. Open **/blog**. The latest article leads the archive. Select its category or tag to filter, or use search or the month archive. Filters appear once at least one published article uses a term. The article link opens the Vestage article at `/blog/{post-slug}`.
7. If the navigation still opens the homepage section, edit the saved Blog URL and journal archive destination on **Pages → Home** to **/blog**.
