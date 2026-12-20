import { cache } from "react";
import { cmsRead } from "./cms";
import eversteadContent from "./everstead-ii.json";
import amberContent from "./amber-hills.json";
import { decodeHTML } from "entities";
import { estateCatalog, type EstateMedia } from "./estate-catalog";

type CmsImage = {
  srcSet?: string;
  url: string;
  alt: string;
  placeholder?: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

async function readWordPress(path:string) {
  return (await cmsRead(path)).body;
}

// A single REST request per render batch, with no shared mutable state across requests.
const mediaQueue = cache(() => new Map<number, (value: CmsImage | null) => void>());

function mediaImage(media: Record<string,unknown>): CmsImage | null {
  const url = text(media.source_url);
  if (!url) return null;
  const details = media.media_details;
  const widths = new Map<number,string>();
  if (isRecord(details) && isRecord(details.sizes)) {
    const ratio = Number(details.width) / Number(details.height);
    for (const size of Object.values(details.sizes)) {
      if (!isRecord(size) || !text(size.source_url)) continue;
      const width = Number(size.width);
      if (width >= 300 && Math.abs(width / Number(size.height) - ratio) < .02)
        widths.set(width,text(size.source_url));
    }
    if (widths.size) widths.set(Number(details.width),url);
  }
  return {url,alt:text(media.alt_text),srcSet:Array.from(widths,([w,u])=>u+" "+w+"w").join(", ") || undefined};
}

const getImage = cache(async (id:unknown):Promise<CmsImage|null> => {
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) return null;
  const queue=mediaQueue();
  return new Promise(resolve=>{
    queue.set(id,resolve);
    if(queue.size!==1) return;
    queueMicrotask(async()=>{
      const batch=new Map(queue);
      queue.clear();
      const ids=Array.from(batch.keys()).sort((a,b)=>a-b);
      const results=new Map<number,CmsImage|null>();
      try {
        for(let start=0;start<ids.length;start+=100){
          const include=ids.slice(start,start+100).join(",");
          const items=await readWordPress("/wp-json/wp/v2/media?include="+include+"&per_page=100&_fields=id,source_url,alt_text,media_details");
          for(const item of items) results.set(item.id,mediaImage(item));
        }
      } catch(error) {
        console.error("WordPress media batch failed",error);
      } finally {
        batch.forEach((finish,key)=>finish(results.get(key)??null));
      }
    });
  });
});

function buttonDestination(value: unknown): string | null {
  const href = text(value);

  if (/[\s\\]/.test(href)) return null;
  if (/^#[\w-]+$/.test(href)) return href;
  if (/^\/(?!\/)/.test(href)) return href;

  try {
    const url = new URL(href);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

type HomepageLink = { label: string; href: string };

function getLink(label: unknown, destination: unknown, fallback?: HomepageLink) {
  const title = text(label);
  const href = buttonDestination(destination);

  if (!title && !text(destination)) return fallback ?? null;
  return title && href ? { label: title, href } : null;
}

function pageIntroduction(page?: { content?: { rendered?: string }; excerpt?: unknown }) {
  const paragraph = text(page?.content?.rendered).match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
  return plainPostText({ rendered: paragraph }) || plainPostText(page?.excerpt);
}

export async function readSitePages() {
  const defaults = {
    pageSeo: {} as Record<string,Record<string,unknown>>,
    company: {} as Record<string,string>,
    fields: {} as Record<string, unknown>,
    estateFields: {} as Record<string, unknown>,
    aboutFields: {} as Record<string, unknown>,
    servicesFields: {} as Record<string, unknown>,
    teamFields: {} as Record<string, unknown>,
    teamTitle: "",
    teamIntro: "",
    servicesTitle: "",
    servicesIntro: "",
    aboutTitle: "",
    aboutIntro: "",
    portfolioPageId: 0,
    portfolioTitle: "",
    portfolioSummary: "",
    journalTitle: "Latest real estate insights",
    journalSummary: "Guides to estate locations, plot layouts and the questions to ask before buying land.",
  };
  if (!process.env.WORDPRESS_URL) return defaults;
  try {
    const pages = await readWordPress(
      `/wp-json/wp/v2/pages?slug=home,journal,estates,contact,about,services,team&per_page=7&_fields=id,slug,acf,title,excerpt,content,vestage_listings,vestage_company`,
    );
    if (!Array.isArray(pages) || !pages.length) throw new Error("WordPress returned no site pages");
    const team = pages.find(page => page?.slug === "team");
    const services = pages.find(page => page?.slug === "services");
    const about = pages.find(page => page?.slug === "about");
    const home = pages.find(page => page?.slug === "home");
    const journal = pages.find(page => page?.slug === "journal");
    const estates = pages.find(page => page?.slug === "estates");
    const contact = pages.find(page => page?.slug === "contact");
    const company:Record<string,string> = isRecord(home?.vestage_company) ? home.vestage_company : {};
    const fields: Record<string, unknown> = {
      ...(isRecord(home?.acf) ? home.acf : defaults.fields),
      officeAddress: company.address || contact?.acf?.contact_address,
      footer_address:company.address || contact?.acf?.contact_address || home?.acf?.footer_address,
      footer_email:company.email || contact?.acf?.contact_email || home?.acf?.footer_email,
      footer_second_phone:company.second_phone,
      footer_phone:company.phone || contact?.acf?.contact_phone || home?.acf?.footer_phone,
      footer_instagram_url:company.instagram || home?.acf?.footer_instagram_url,
      footer_facebook_url:company.facebook || home?.acf?.footer_facebook_url,
      footer_linkedin_url:company.linkedin || home?.acf?.footer_linkedin_url,
      header_wordmark:company.name || home?.acf?.header_wordmark,
    };
    // Older installations still expose the portfolio group on Home until it is reassigned.
    const estateFields = isRecord(estates?.acf) && Object.keys(estates.acf).some(name => /^(estate_|portfolio_)/.test(name))
      ? estates.acf : fields;
    return {
      fields, company, pageSeo:Object.fromEntries(pages.map(p=>[p.slug,p.acf||{}])) as Record<string,Record<string,unknown>>, estateFields: { ...estateFields, listings: estates?.vestage_listings },
      aboutFields: isRecord(about?.acf) ? about.acf : defaults.aboutFields,
      teamFields: isRecord(team?.acf) ? team.acf : defaults.teamFields,
      teamTitle: plainPostText(team?.title),
      teamIntro: pageIntroduction(team),
      servicesTitle: plainPostText(services?.title),
      servicesIntro: pageIntroduction(services),
      servicesFields: isRecord(services?.acf) ? services.acf : defaults.servicesFields,
      aboutTitle: plainPostText(about?.title),
      aboutIntro: pageIntroduction(about),
      portfolioPageId: typeof estates?.id === "number" ? estates.id : 0,
      portfolioTitle: estates ? plainPostText(estates.title) : text(fields.estates_headline),
      portfolioSummary: estates ? pageIntroduction(estates) : text(fields.estates_summary),
      journalTitle: plainPostText(journal?.title) || defaults.journalTitle,
      journalSummary: pageIntroduction(journal) || defaults.journalSummary,
    };
  } catch (error) {
    // A failed regeneration must leave the last successful Next.js cache entry intact.
    console.error("Could not load the WordPress pages.", error);
    throw error;
  }
}

export async function readHomepageImage(id: unknown): Promise<CmsImage | null> {
  try {
    return await getImage(id);
  } catch (error) {
    console.error("Could not load a WordPress homepage image.", error);
    return null;
  }
}

function plainPostText(value: unknown) {
  if (!isRecord(value)) return "";
  const html = text(value.rendered).replace(/<br\b[^>]*>|<\/(?:p|div|li|h[1-6]|blockquote|td|th)>/gi, " ");
  return decodeHTML(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
}

type JournalPost = {
  id: number;
  title: string;
  href: string;
  excerpt: string;
  date: string;
  image: CmsImage | null;
  category: string;
  author: string;
  minutes: number | null;
};

type JournalTerm = { id?:number; slug: string; name: string };

function journalTerms(embedded: Record<string, unknown>, taxonomy: string): JournalTerm[] {
  const terms = embedded["wp:term"];
  return Array.isArray(terms) ? terms.flat().flatMap(term =>
    term?.taxonomy === taxonomy && text(term.slug) ? [{id:Number(term.id), slug: text(term.slug), name: decodeHTML(text(term.name))}] : []
  ) : [];
}

type JournalQuery={page?:number; search?:string; tags?:string; categories?:string; vestage_month?:string; exclude?:string};
async function readJournal(limit:number, slug?:string, filters:JournalQuery={}) {
  const articles = [];
  const page = filters.page || 1;
  let pages = 1;
  {
    const url = new URL("/wp-json/wp/v2/posts", process.env.WORDPRESS_URL);
    url.search = new URLSearchParams({status:"publish", per_page:String(Math.min(limit, 100)), page:String(page),
      orderby:"date", order:"desc", _embed:"author,wp:term,wp:featuredmedia",
      _fields:"id,date,slug,title,excerpt,content,acf,comment_status,_links,_embedded"}).toString();
    for (const [key,val] of Object.entries(filters)) if(val) url.searchParams.set(key,String(val));
    if (slug) url.searchParams.set("slug",slug);
    url.searchParams.set("vestage","1");
    const response = await cmsRead(url.pathname+url.search);
    pages = response.pages;
    const posts:unknown = response.body;
    if (!Array.isArray(posts)) throw new Error("Expected a WordPress post list");
    articles.push(...posts.flatMap((post: unknown) => {
      if (!isRecord(post) || typeof post.id !== "number") return [];
      const postSlug = text(post.slug);
      if (!postSlug || postSlug==="hello-world" || (isRecord(post.content) && post.content.protected)) return [];
      const href = "/blog/" + encodeURIComponent(postSlug).replace(/%25([a-f0-9]{2})/gi, "%$1");
      if (isRecord(post.excerpt) && post.excerpt.protected) return [];
      const embedded = isRecord(post._embedded) ? post._embedded : {};
      const media = embedded["wp:featuredmedia"];
      const attachment = Array.isArray(media) ? media[0] : null;
      const image = isRecord(attachment) && text(attachment.source_url)
        ? { url: text(attachment.source_url), alt: text(attachment.alt_text) } : null;
      const categories = journalTerms(embedded,"category");
      const tags = journalTerms(embedded,"post_tag");
      const author = Array.isArray(embedded.author) ? embedded.author[0] : null;
      const body = plainPostText(post.content);
      return [{
        seo:isRecord(post.acf)?post.acf:{}, id: post.id, title: plainPostText(post.title) || "Untitled article", href,
        excerpt: plainPostText(post.excerpt), date: text(post.date).slice(0, 10), image,
        commentsOpen: post.comment_status === "open",
        html: slug && isRecord(post.content) ? text(post.content.rendered) : "",
        categories, tags, category: categories[0]?.name || "", author: /admin/i.test(text(author?.name)) ? "Vestage Editorial Team" : decodeHTML(text(author?.name)),
        minutes: body ? Math.ceil(body.split(/\s+/).length / 220) : null,
      }];
    }));
  }
  return {articles:articles.slice(0,limit), pages};
}

async function getLatestPosts(): Promise<JournalPost[]> {
  if (!process.env.WORDPRESS_URL) return [];
  try { return (await readJournal(4)).articles.slice(0,3); }
  catch (error) {
    console.error("Could not load the WordPress journal.", error);
    return [];
  }
}

const sampleReviews = [
  ["Ada M.", "First-time buyer", "Walking through the rooms made it much easier to picture where we would spend time together."],
  ["Tunde K.", "Property investor", "Having the viewing notes in one place helped me compare the two layouts afterwards."],
  ["Ife O.", "Home seeker", "I liked having time to walk the street and ask about the route to work."],
  ["Chidi N.", "Family buyer", "We came with questions about light and garden space. Seeing both in person made the shortlist simpler."],
  ["Amaka E.", "Home seeker", "Looking at the floor plan alongside the actual rooms gave me a better sense of scale."],
  ["Femi A.", "First-time buyer", "I left the visit knowing which documents to ask for and what I wanted to look at again."],
  ["Bisi D.", "Family buyer", "Standing in the courtyard helped us decide which features mattered most to our family."],
  ["Efe T.", "Property investor", "Being able to compare access, layout and setting side by side made the visit worthwhile."],
];

function getTestimonials(fields: Record<string, unknown>) {
  const entries = sampleReviews.flatMap((_, i) => {
    const prefix = `review_${i + 1}_`;
    const name = text(fields[prefix + "name"]);
    const quote = text(fields[prefix + "quote"]);
    const rating = Number(fields[prefix + "rating"]);
    return name && quote ? [{ name, quote, role: text(fields[prefix + "role"]),
      rating: Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : 0 }] : [];
  });
  const sample = entries.length === 0;
  return {
    eyebrow: text(fields.reviews_eyebrow) || "Testimonials",
    headline: text(fields.reviews_headline) || "The view from",
    accent: text(fields.reviews_accent) || (text(fields.reviews_headline) ? "" : "our buyers."),
    summary: text(fields.reviews_summary) || "Perspectives on comparing properties and choosing where to buy.",
    sample,
    items: sample ? sampleReviews.map(([name, role, quote], i) => ({ name, role, quote, rating: i % 3 === 2 ? 4 : 5 })) : entries,
  };
}

const approachTopics = [
  {
    key: "location",
    title: "Start with the location",
    summary: "Look at access, nearby amenities and how the area fits the way you want to live or invest.",
  },
  {
    key: "documentation",
    title: "Know the paperwork",
    summary: "Ask which documents are available, what they cover and what to verify before committing.",
  },
  {
    key: "inspection",
    title: "See it for yourself",
    summary: "An inspection helps you assess the property, its surroundings and the details a listing can miss.",
  },
];

const viewingQuestions = [
  {
    question: "How do I find out which plots are available?",
    answer: "Browse the estates and send us the name of one you like. Ask for the latest plot sizes, prices and payment terms for that estate.",
  },
  {
    question: "Can anyone inspect an estate?",
    answer: "Yes. You’re welcome to inspect an estate even if you’re still comparing options. Contact our team for directions and current inspection times.",
  },
  {
    question: "What documents can I review before buying?",
    answer: "Ask for the property details, a written breakdown of costs and the documents available for review. Keep these together so you can compare your options.",
  },
];

const servicePreviews = [
  { title: "Residential property", summary: "Compare home layouts, outdoor spaces and the neighbourhoods around them.", image: "courtyard", alt: "A residence opening onto a planted courtyard", label: "Explore estates", href: "#estates" },
  { title: "Property advisory", summary: "Bring your priorities, budget and timing into the same conversation before choosing a property.", image: "advisory", alt: "An adviser reviewing a residential site plan", label: "Our approach", href: "#approach" },
  { title: "Smart living", summary: "Explore how lighting, access and connected features can fit into daily life at home.", image: "technology", alt: "A home control panel beside timber cladding", label: "Explore estates", href: "/estates" },
];

const teamPreviews = [
  { title: "Property adviser", role: "Residential enquiries", image: "adviser" },
  { title: "Development planner", role: "Estate planning", image: "planner" },
  { title: "Estate liaison", role: "Site inspections", image: "coordinator" },
  { title: "Client liaison", role: "Buyer support", image: "liaison" },
];

function placeholderImage(name: string, alt: string): CmsImage {
  return { url: `/homepage/${name}-placeholder.webp`, alt, placeholder: true };
}

async function readBrand(fields: Record<string, unknown>) {
  const [logo, onDark] = await Promise.all([
    readHomepageImage(fields.brand_logo),
    readHomepageImage(fields.brand_logo_on_dark),
  ]);
  return {
    wordmark: text(fields.header_wordmark) || "Vestage",
    logo: logo?.url || "/brand/vestage-green.png",
    heroLogo: onDark?.url || "/brand/vestage-white.png",
  };
}

export async function getSiteHeader() {
  const { fields, estateFields } = await readSitePages();
  const [brand, cards] = await Promise.all([readBrand(fields), readEstateCards(estateFields)]);
  return siteHeader(fields, brand, cards);
}

type Availability = "available" | "sold-out" | "unspecified";

function estateAvailability(selection: unknown, status: string): Availability {
  if(selection==="selling-fast") return "available";
  if(selection==="coming-soon") return "unspecified";
  if (selection === "available" || selection === "sold-out" || selection === "unspecified") return selection;
  const label = status.trim().toLowerCase();
  if (["sold out", "sold-out", "fully sold", "fully subscribed"].includes(label)) return "sold-out";
  if (["available", "selling", "now selling", "selling fast", "on sale", "open for sale"].includes(label)) return "available";
  return "unspecified";
}

function readEstateCards(fields: Record<string, unknown>) {
  const usedIds = new Set<string>();
  // Published child pages override matching legacy slots or extend the catalogue.
  type Listing = {
    preview: (typeof estateCatalog)[number] | null;
    slug: string;
    child: Record<string, unknown> | null;
  };
  const entries: Listing[] = estateCatalog.map((preview, index) => ({
    preview,
    slug: text(fields[`estate_${index + 1}_slug`]) || preview.id,
    child: null,
  }));
  for (const child of Array.isArray(fields.listings) ? fields.listings : []) {
    if (!isRecord(child)) continue;
    const slug = text(child.slug);
    if(child.hidden || child.availability==="archived") {
      const index=entries.findIndex(item=>item.slug===slug);
      if(index>=0) entries.splice(index,1);
      continue;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !text(child.title)) continue;
    const entry = entries.find(item => item.slug === slug);
    if (entry) entry.child = child;
    else if (!estateCatalog.some(item => item.id === slug)) {
      entries.push({ preview: null, slug, child });
    }
  }
  const published=entries.filter(({child,preview})=>child || (preview &&
    (!process.env.WORDPRESS_URL || text(fields["estate_"+(estateCatalog.indexOf(preview)+1)+"_title"]))));
  return Promise.all(published.map(async ({preview, child, slug}, index) => {
    const number = preview ? estateCatalog.indexOf(preview)+1 : estateCatalog.length+published.slice(0,index+1).filter(e=>!e.preview).length;
    const prefix = `estate_${number}_`;
    const value = (key: string) => child?.[key] || (preview ? fields[prefix + key] : undefined);
    const title = text(value("title"));
    const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      && !usedIds.has(slug) && !estateCatalog.some(other => other !== preview && other.id === slug);
    const id = validId ? slug : preview?.id ?? slug;
    usedIds.add(id);
    const usePreset = !!preview && id === preview.id && (!preview.concept || !title || title === preview.title);
    const status = child ? text(child.status) : text(value("status"));
    const choice = child?.availability && child.availability!=="auto"
      ? child.availability : child ? "auto" : fields[prefix+"availability"];
    const availability = usePreset && !status && (!choice || choice === "auto")
      ? preview.availability : estateAvailability(choice, status);
    const availabilityLabel = { available: "Available", "sold-out": "Sold out", unspecified: "" }[availability];
    const details = usePreset && id === "everstead-estate-ii" ? eversteadContent :
      usePreset && id === "amber-hills" ? { area: "14 hectares", tenure: "FCDA R of O", location: "Behind NAF Valley, Asokoro Extension, Abuja" } : null;
    const detailHref = "/estates/" + id;
    return {
      number, id, detailHref, usePreset, concept: !child && usePreset && Boolean(preview.concept),
      availability,
      title: title || preview?.title || id,
      summary: text(value("summary")) || (usePreset ? preview.summary : ""),
      image: await readHomepageImage(value("image")) ?? (usePreset ? preview.cover : null),
      price:text(child?.price),
      status: choice==="selling-fast" ? "Selling fast" : choice==="coming-soon" ? "Coming soon" : (choice && choice !== "auto" && estateAvailability("auto", status) !== availability ? "" : status) || availabilityLabel,
      type: text(value("type")) || (usePreset ? preview.type : ""),
      area: text(value("area")) || details?.area || "",
      tenure: text(value("tenure")) || details?.tenure || "",
      location: text(value("location")) || details?.location || (usePreset ? preview.location || "" : ""),
      link: { label: text(value("button_label")) || "View estate", href: buttonDestination(value("button_url"))?.replace(/^\/contact(?:#enquiry)?$/, "/contact?estate="+id+"#enquiry") || detailHref },
    };
  }));
}

function socialLinks(fields: Record<string, unknown>) {
  const email = text(fields.footer_email) || "info@vestagelimited.com";
  const linkedin = buttonDestination(fields.footer_linkedin_url);
  return [
    {label: "Instagram", href: buttonDestination(fields.footer_instagram_url) || "https://www.instagram.com/vestagelimited?evlk=MWpuOHZ3aDUwN2h3Mw=="},
    {label: "Facebook", href: buttonDestination(fields.footer_facebook_url) || "https://www.facebook.com/share/1FLJiANgap/"},
    {label: "Email", href: "mailto:" + email},
    ...(linkedin ? [{label:"LinkedIn", href:linkedin}] : []),
  ];
}

function siteHeader(fields: Record<string, unknown>, brand: Awaited<ReturnType<typeof readBrand>>, estateCards: Awaited<ReturnType<typeof readEstateCards>>) {
  return {
    ...brand,
    socials: socialLinks(fields),
    menu: Object.fromEntries([
      ["home", "Home", "/"], ["about", "About Us", "/about"], ["portfolio", "Project Portfolio", "/estates"],
      ["blog", "Blog", "/blog"], ["contact", "Contact Us", "/contact"], ["cta", "Enquire About a Plot", "/contact#enquiry"],
    ].map(([key, label, href]) => [key, {
      label: text(fields["menu_" + key + "_label"]) || label,
      href: buttonDestination(fields["menu_" + key + "_url"]) || href,
    }])),
    estatesMenuLabel: text(fields.menu_estates_label) || "Browse Estates",
    browseLabel: text(fields.nav_estates_label) || "Browse estates",
    estateNote: text(fields.nav_estates_note) || `${estateCards.length} estates to explore`,
    estateLinks: estateCards.map((card) => ({
      label: card.title,
      summary: card.summary,
      image: card.image?.url,
      srcSet: card.image?.srcSet,
      availability: card.availability,
      status: card.status,
      href: card.detailHref,
    })),
    services: getLink(fields.nav_services_label, fields.nav_services_url, { label: "Services", href: "/services" }),
    team: getLink(fields.nav_team_label, fields.nav_team_url, { label: "Team", href: "/team" }),
    blog: getLink(fields.nav_blog_label, fields.nav_blog_url, { label: "Blog", href: "/blog" }),
    navigation: getLink(fields.header_nav_label, fields.header_nav_url, {
      label: "About Vestage",
      href: "/about",
    }),
    collection: getLink(fields.collection_nav_label, fields.collection_nav_url, {
      label: "View full portfolio", href: "/estates",
    }),
    visit: getLink(fields.visit_nav_label, fields.visit_nav_url, {
      label: "Contact us", href: "/contact",
    }),
    button: getLink(fields.header_button_label, fields.header_button_url, {
      label: "Enquire about a plot",
      href: "/contact#enquiry",
    }),
  };
}

function siteFooter(fields: Record<string, unknown>) {
  return {
    address: text(fields.footer_address) || text(fields.officeAddress) || "Abuja, Nigeria",
    socialLabel: text(fields.footer_social_label) || "Follow us",
    summary: text(fields.footer_summary) || "Residential property, estate planning and a more considered approach to finding a home.",
    estatesLabel: text(fields.footer_estates_label) || "Estates",
    companyLabel: text(fields.footer_company_label) || "Company",
    quickLabel: text(fields.footer_quick_label) || "Quick links",
    quickLinks: [
      ["Browse estates", "/estates"], ["Journal & insights", "/blog"],
      ["Ask about a plot", "/contact#enquiry"], ["Our approach", "#approach"],
    ].map(([label, href], i) => getLink(fields[`footer_quick_${i + 1}_label`], fields[`footer_quick_${i + 1}_url`], { label, href })),
    socials: socialLinks(fields),
    company: text(fields.header_wordmark) || text(fields.footer_company) || "Vestage Limited",
    email: text(fields.footer_email) || "info@vestagelimited.com",
    phone: text(fields.footer_phone),
    secondPhone: text(fields.footer_second_phone),
  };
}

function readServiceCards(fields: Record<string, unknown>) {
  return Promise.all(servicePreviews.map(async (preview, index) => {
  const prefix = `service_${index + 1}_`;
  const image = await readHomepageImage(fields[prefix + "image"]);
  return {
    title: text(fields[prefix + "title"]) || preview.title,
    summary: text(fields[prefix + "summary"]) || preview.summary,
    image: image ?? placeholderImage(preview.image, preview.alt),
    link: getLink(fields[prefix + "button_label"], fields[prefix + "button_url"], {
      label: preview.label, href: preview.href,
    }),
  };
}));
}

function readTeamMembers(fields: Record<string, unknown>) {
  return Promise.all(teamPreviews.map(async (preview, index) => {
  const prefix = `team_member_${index + 1}_`;
  const portrait = await readHomepageImage(fields[prefix + "image"]);
  return {
    name: text(fields[prefix + "name"]) || preview.title,
    role: text(fields[prefix + "role"]) || preview.role,
    portrait: portrait ?? placeholderImage(preview.image + "-color", "Illustrative studio portrait"),
    email: text(fields[prefix + "email"]),
    phone: text(fields[prefix + "phone"]),
  };
}));
}

function teamSection(fields: Record<string, unknown>, members: Awaited<ReturnType<typeof readTeamMembers>>) {
  return {
      headline: text(fields.team_headline) || "Our team",
      summary: text(fields.team_summary) || "Find the right person for questions about properties, estate plans and site visits.",
      link: getLink(fields.team_button_label, fields.team_button_url, { label: "View full team", href: "/team" }),
      members,
    };
}

const heroSlides = [
  {
    headline: "Securing value",
    summary: "Secure your future with trusted real estate opportunities, seamless property ownership, and lasting value.",
    image: "/estates/Amber Hills Asokoro Extension/IMG_0741.JPEG",
  },
  {
    headline: "Redefining real estate, one opportunity at a time.",
    summary: "Experience a smarter approach to real estate. We connect you with exceptional properties and investment opportunities through innovation, integrity, and excellence.",
    image: "/estates/Everstead Estate II/3 Bedroom Block of Flats 750SQM 3D view 1.jpg.jpeg",
  },
  {
    headline: "One click closer to the home you deserve.",
    summary: "Explore properties designed around your comfort, dreams, and future.",
    image: "/estates/Everstead Estate II/6 Bedroom Fully Detached Duplex with attached BQ 500SQM 3D view 2.jpg.jpeg",
  },
];

function acquisitionContent(fields:Record<string,unknown>){
  return {
      title: text(fields.acquisition_title) || "Seamless Acquisition Guaranteed.",
      summary: text(fields.acquisition_summary) || "A transparent, fully documented procedure designed to secure your asset with absolute clarity and zero friction.",
      label: text(fields.acquisition_label) || "Secure Your Plot",
      href: buttonDestination(fields.acquisition_url) || "/contact#enquiry",
      steps: [
        ["Consultation", "Speak with our investment advisors to align your portfolio goals with our available estate options."],
        ["Site Inspection", "Schedule a physical or comprehensive virtual tour of the estate layout and ongoing infrastructure."],
        ["Documentation", "Review the Contract of Sale and verify the registered global title with your legal partners."],
        ["Allocation", "Upon payment clearance, receive your physical plot allocation, Deed of Assignment, and Survey Plan."],
      ].map(([title, summary], i) => ({
        title: text(fields[`acquisition_${i + 1}_title`]) || title,
        summary: text(fields[`acquisition_${i + 1}_summary`]) || summary,
      })),
    };
}

export async function getHomepage() {
  const [{ fields, estateFields, journalTitle, journalSummary }, posts] = await Promise.all([readSitePages(), getLatestPosts()]);
  const [brand, slides, introImage, aboutImage, highlights, serviceCards, estateCards, members] = await Promise.all([
    readBrand(fields),
    Promise.all(heroSlides.map(async (slide, i) => {
      const prefix = `hero_slide_${i + 1}_`;
      return {
        headline: text(fields[prefix + "headline"]) === slide.headline.toUpperCase()
          ? slide.headline : text(fields[prefix + "headline"]) || slide.headline,
        summary: text(fields[prefix + "summary"]) || slide.summary,
        image: await readHomepageImage(fields[prefix + "image"]) ?? { url: slide.image, alt: "" },
      };
    })),
    readHomepageImage(fields.intro_image),
    readHomepageImage(fields.about_feature_image),
    Promise.all([
      ["Land acquisition", "Compare available plots by location, size and budget before choosing where to build.", "terraces", "Browse estates", "/estates"],
      ["Property advisory", "Talk through title documents, payment schedules and the costs to plan for before you buy.", "advisory", "Talk to an adviser", "/contact#enquiry"],
      ["Estate tours", "Walk the site with our team or arrange a virtual tour to explore the estate from home.", "inspection", "Arrange a tour", "/contact?type=inspection#enquiry"],
    ].map(async ([title, summary, photo, label, href], i) => {
      const key = `highlight_${i + 1}_`;
      return {
        title: text(fields[key + "title"]) || title,
        summary: text(fields[key + "summary"]) || summary,
        image: await readHomepageImage(fields[key + "image"]) ?? placeholderImage(photo, title),
        label: text(fields[key + "label"]) || label,
        href: buttonDestination(fields[key + "url"]) || href,
      };
    })),
    readServiceCards(fields),
    readEstateCards(estateFields),
    readTeamMembers(fields),
  ]);

  const figureDefaults = [
    [estateCards.length, "Estate previews", "Browse the residential settings in our collection."],
    [serviceCards.length, "Service areas", "Explore the support available for your property search."],
    [members.length, "Team profiles", "Find a contact for planning, enquiries or a visit."],
  ] as const;

  return {
    posts,
    journal: {
      title: journalTitle,
      summary: journalSummary,
      eyebrow: text(fields.journal_eyebrow) || "Journal & insights",
      archiveLabel: text(fields.journal_archive_label) || "Explore all insights",
      archiveUrl: buttonDestination(fields.journal_archive_url) || "/blog",
      readLabel: text(fields.journal_read_label) || "Read article",
    },
    testimonials: getTestimonials(fields),
    figures: figureDefaults.map(([count, label, summary], i) => ({
      value: text(fields[`figure_${i + 1}_value`]) || String(count),
      label: text(fields[`figure_${i + 1}_label`]) || label,
      summary: text(fields[`figure_${i + 1}_summary`]) || summary,
    })),
    header: siteHeader(fields, brand, estateCards),
    hero: {
      slides,
      interval: Math.min(60, Math.max(3, Number(fields.slider_interval_seconds) || 7)) * 1000,
      welcome: text(fields.slider_welcome) || "Welcome to",
      brand: text(fields.slider_brand) || "Vestage Limited",
      primary: getLink(fields.slider_primary_label, fields.slider_primary_url, {label:"Explore Opportunities", href:"/estates"}),
      secondary: getLink(fields.slider_secondary_label, fields.slider_secondary_url, {label:"Book a free consultation", href:"/contact"}),
    },
    introduction: {
      eyebrow: text(fields.intro_eyebrow) || "Who we are",
      headline: text(fields.intro_headline) || "Real estate starts with what matters to you.",
      summary:
        text(fields.intro_summary) ||
        "Whether you’re choosing land for your first home or comparing investment locations, start here. Explore our estates and speak directly with the team about plots and purchase terms.",
      image: introImage ?? {
        url: "/homepage/intro-placeholder.webp",
        alt: "Concept image of a contemporary home framed by tropical greenery",
        placeholder: true,
      },
      button: getLink(fields.intro_button_label, fields.intro_button_url, {
        label: "How we think about property",
        href: "#approach",
      }),
    },
    aboutFeature: {
      display: fields.about_display === "original" || fields.about_display === "feature" ? fields.about_display : "both",
      eyebrow: text(fields.about_feature_eyebrow) || "About Vestage",
      title: text(fields.about_feature_title) || "What makes a place",
      accent: text(fields.about_feature_accent) || (text(fields.about_feature_title) ? "" : "feel like home?"),
      summary: text(fields.about_feature_summary) || "Start with the neighbourhood. Compare the roads you’ll use, the land you can build on and the spaces your family will share. Our estate profiles bring those details together.",
      image: aboutImage ?? {
        url: "/homepage/about-courtyard.webp",
        alt: "Architectural concept of a shaded tree beside a sunlit ochre courtyard wall",
        placeholder: true,
      },
      button: getLink(fields.about_feature_button_label, fields.about_feature_button_url, {
        label: "Meet the team", href: "/team",
      }),
    },
    approach: {
      headline: text(fields.approach_headline) || "What to look for in a property",
      summary:
        text(fields.approach_summary) ||
        "A few practical questions can make your next property decision clearer.",
      topics: approachTopics.map(({ key, title, summary }) => ({
        key,
        title: text(fields[`approach_${key}_title`]) || title,
        summary: text(fields[`approach_${key}_summary`]) || summary,
      })),
    },
    services: {
      eyebrow: text(fields.services_eyebrow) || "What we do",
      headline: text(fields.services_headline) || "Our services",
      summary: text(fields.services_summary) || "From comparing homes to arranging a visit, find support for each stage of your search.",
      cards: serviceCards,
      ticker: [
        ...serviceCards.map(card => card.title),
        ...["Land acquisition", "Estate development", "Site inspections", "Payment planning"].map(
          (label, i) => text(fields[`services_ticker_${i + 4}`]) || label,
        ),
      ],
    },
    estates: {
      headline: text(fields.estates_headline) || "Our estates",
      summary: text(fields.estates_summary) || "Explore estate layouts and find the setting that suits your plans.",
      link: getLink(fields.estates_button_label, fields.estates_button_url, { label: "View full portfolio", href: "/estates" }),
      cards: estateCards,
    },
    team: teamSection(fields, members),
    highlights,
    acquisition: acquisitionContent(fields),
    faq: {
      headline: text(fields.faq_headline) || "Frequently Asked Questions",
      summary: text(fields.faq_summary) ||
        "Find out how to check availability, inspect an estate and review the purchase details.",
      items: viewingQuestions.map((item, index) => ({
        question: text(fields[`faq_question_${index + 1}`]) || item.question,
        answer: text(fields[`faq_answer_${index + 1}`]) || item.answer,
      })),
    },
    newsletter: {
      title: text(fields.newsletter_title) || "Get estate updates",
      summary: text(fields.newsletter_summary) || "Get news about new estates, available plots and upcoming tours in your inbox.",
      button: text(fields.newsletter_button) || "Subscribe",
      notice: (text(fields.newsletter_notice) !== "Newsletter sign-ups are coming soon." && text(fields.newsletter_notice)) || "Confirm your email to receive Vestage updates. Unsubscribe at any time.",
    },
    footer: siteFooter(fields),
  };
}

export async function getEstatesPortfolio() {
  const { company, fields: homeFields, estateFields: fields, portfolioTitle, portfolioSummary, portfolioPageId } = await readSitePages();
  const [brand, cards, cover] = await Promise.all([
    readBrand(homeFields), readEstateCards(fields), readHomepageImage(fields.portfolio_image),
  ]);
  const steps = [
    ["Tell us what matters", "Share your preferred location, budget and the kind of home you have in mind."],
    ["Walk the estate", "Visit the site to compare layouts, street access and everyday amenities."],
    ["Review the details", "Ask for the property documents, cost breakdown and terms for your chosen plot."],
    ["Agree the next steps", "Confirm the payment schedule and handover arrangements with the estate team."],
  ];
  return {
    cards, portfolioPageId, agentPhone: text(company.phone), header: siteHeader(homeFields, brand, cards), footer: siteFooter(homeFields),
    filters: {
      all: text(fields.portfolio_filter_all_label) || "All estates",
      available: text(fields.portfolio_filter_available_label) || "Available",
      "sold-out": text(fields.portfolio_filter_sold_label) || "Sold out",
    },
    statLabels: ["Estate profiles", "Home types", "Listed available", "Listed sold out"].map(
      (label, i) => text(fields[`portfolio_stat_${i + 1}_label`]) || label,
    ),
    eyebrow: text(fields.portfolio_eyebrow) || "Portfolio",
    title: portfolioTitle || "Our estates",
    summary: portfolioSummary || "Compare estate locations, layouts and plot options. Open an estate profile for details, or ask our team for current prices and availability.",
    image: cover ?? placeholderImage("terraces", "Architectural concept of residences along a shared garden walk"),
    acquisition: acquisitionContent(homeFields),
    processTitle: text(fields.portfolio_process_title) || "How to buy a plot.",
    processSummary: text(fields.portfolio_process_summary) || "Take it one step at a time with the Vestage team.",
    processLink: getLink(fields.portfolio_process_button_label, fields.portfolio_process_button_url, {
      label: "Ask about buying a plot", href: "/contact#enquiry",
    }),
    steps: steps.map(([title, summary], i) => ({
      title: text(fields[`portfolio_step_${i + 1}_title`]) || title,
      summary: text(fields[`portfolio_step_${i + 1}_summary`]) || summary,
    })),
    enquiryTitle: text(fields.portfolio_enquiry_title) || "Which estate feels right for you?",
    enquirySummary: text(fields.portfolio_enquiry_summary) || "Tell us which estate caught your eye. We can help with current prices, plot sizes and inspection details.",
    enquiryLink: getLink(fields.portfolio_enquiry_button_label, fields.portfolio_enquiry_button_url, {
      label: "Talk to Vestage", href: "/contact#enquiry",
    }),
  };
}

function lines(value: unknown) {
  return text(value).split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

async function detailImages(fields: Record<string, unknown>, prefix: string, count: number) {
  const images = await Promise.all(Array.from({ length: count }, (_, i) => readHomepageImage(fields[prefix + (i + 1)])));
  return images.filter((image): image is CmsImage => image !== null);
}

export async function getEstateDetail(id: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return null;
  const portfolio = await getEstatesPortfolio();
  const card = portfolio.cards.find(item => item.id === id);
  if (!card) return null;
  const preset = card.usePreset ? estateCatalog[card.number - 1] : null;
  let fields: Record<string, unknown> = {};
  let paragraphs: string[] = [];
  if (portfolio.portfolioPageId) {
    try {
      const pages = await readWordPress(`/wp-json/wp/v2/pages?parent=${portfolio.portfolioPageId}&slug=${id}&status=publish&per_page=1&_fields=acf,content`);
      const page = Array.isArray(pages) ? pages[0] : null;
      if (isRecord(page?.acf)) fields = page.acf;
      paragraphs = Array.from(text(page?.content?.rendered).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi),
        match => plainPostText({ rendered: match[1] })).filter(Boolean);
    } catch (error) {
      console.error("Could not load the estate detail page.", error);
      throw error;
    }
  }
  const [hero, plan, gallery, prototypes, banners, featureIcons] = await Promise.all([
    readHomepageImage(fields.detail_hero_image), readHomepageImage(fields.detail_plan_image),
    detailImages(fields, "detail_gallery_", 12), detailImages(fields, "detail_prototype_", 6),
    detailImages(fields, "detail_banner_", 3),
    Promise.all(Array.from({length:20},(_,i)=>readHomepageImage(fields["detail_feature_icon_"+(i+1)]))),
  ]);
  const custom = Boolean(fields.detail_custom_only);
  const amber = !custom && id === "amber-hills";
  const everstead = !custom && id === "everstead-estate-ii";
  const heroImage: EstateMedia = hero ?? (amber ? amberContent.prototypes[0] : everstead ? eversteadContent.prototypes[0] : null)
    ?? card.image ?? placeholderImage("terraces", "Illustrative terrace homes");
  const coordinates = text(fields.detail_coordinates) || (amber ? "9.041638,7.552711" : "");
  const pair = coordinates.split(",").map(part => part.trim());
  const validCoordinates = pair.length === 2 && pair.every(part => /^-?\d+(\.\d+)?$/.test(part))
    && Math.abs(Number(pair[0])) <= 90 && Math.abs(Number(pair[1])) <= 180;
  const rows = lines(fields.detail_features);
  const features = rows.map(row=>row.split("|")[0].trim());
  const sizes = lines(fields.detail_sizes);

  const sold = card.availability === "sold-out";
  const contactHref="/contact?estate="+id+"#enquiry";
  const configured=buttonDestination(fields.detail_button_url);
  const actionHref=configured && /^\/contact(?:[?#]|$)/.test(configured)
    ? (()=>{const url=new URL(configured,"https://vestagelimited.com");url.searchParams.set("estate",id);return url.pathname+url.search+(url.hash||"#enquiry");})()
    : configured;
  return {
    contactHref,
    brochure: Boolean(fields.detail_brochure),
    summaryPlan:text(fields.detail_summary_plan) || text(fields.detail_payment),
    labels: {
      document:text(fields.detail_summary_title_label) || "Title",
      starting:text(fields.detail_summary_price_label) || "Starting price",
      plan:text(fields.detail_summary_plan_label) || "Payment plan",
      brochureTrigger:text(fields.detail_brochure_trigger) || "Get brochure",
      brochureSubmit:text(fields.detail_brochure_submit) || "Email me the brochure",
      brochure:text(fields.detail_brochure_label) || "Brochure",
      missing:text(fields.detail_summary_missing) || "On request",
      price: text(fields.detail_label_price) || "Selling from",
      availability: text(fields.detail_label_availability) || "Availability",
      sold: text(fields.detail_label_sold) || "Sold out",
      request: text(fields.detail_label_request) || "Price on request",
      location: text(fields.detail_label_location) || "Location",
      area: text(fields.detail_label_area) || "Surface Area",
      tenure: text(fields.detail_label_tenure) || "Title Document",
      status: text(fields.detail_label_status) || "Status",
      call: text(fields.detail_label_call) || "Call an agent",
      note: text(fields.detail_label_note) || "Developer’s Note / Extras",
      watch: text(fields.detail_label_watch) || "Watch the estate tour",
      directions: text(fields.detail_label_directions) || "Open directions",
      concept: text(fields.detail_label_concept) || "Illustrative listing",
      download: text(fields.detail_label_download) || "Download",
      full: text(fields.detail_label_full) || "Full size",
    },
    acquisition: fields.detail_hide_process ? null : {
      title: text(fields.detail_process_heading) || portfolio.acquisition.title,
      summary: text(fields.detail_process_summary) || portfolio.acquisition.summary,
      label: text(fields.detail_process_label) || portfolio.acquisition.label,
      href: (buttonDestination(fields.detail_process_url) || portfolio.acquisition.href).replace(/^\/contact(?:#enquiry)?$/,contactHref),
      steps: portfolio.acquisition.steps.map((step,i)=>({
        title: text(fields[`detail_step_${i+1}_title`]) || step.title,
        summary: text(fields[`detail_step_${i+1}_summary`]) || step.summary,
      })),
    },
    headings: {
      about: text(fields.detail_about_heading) || "About the Estate",
      features: text(fields.detail_features_heading) || "Estate Features",
      sizes: text(fields.detail_sizes_heading) || "Available Plot Sizes",
      plan: text(fields.detail_plan_heading) || "Estate Layout",
      tour: text(fields.detail_tour_heading) || "Video tour",
      gallery: text(fields.detail_gallery_heading) || "Gallery",
      prototypes: text(fields.detail_prototypes_heading) || "Approved Prototypes",
      banners: text(fields.detail_banners_heading) || "Social Banners",
      map: text(fields.detail_map_heading) || "Map coordinates",
    },
    card, portfolio, heroImage, showHeroMark: false,
    paragraphs: lines(fields.detail_overview).length ? lines(fields.detail_overview) : paragraphs.length ? paragraphs : [amber ? "Behind NAF Valley in Abuja’s Asokoro Extension, Amber Hills brings homes, shops and leisure spaces together across fourteen hectares. The estate includes gardens, a children’s playground, a gym and places of worship." : everstead ? "Behind Harmony Hills in Katampe Extension, Everstead Phase II brings residential and commercial plots together on a hillside overlooking Abuja. The community includes green spaces, a worship centre, shops, a clinic and a gym." : card.summary].filter(Boolean),
    note: text(fields.detail_note), price: text(fields.detail_price), priceNote: text(fields.detail_price_note),
    payment: text(fields.detail_payment), phone: fields.detail_hide_phone ? "" : portfolio.agentPhone || text(fields.detail_phone) || portfolio.footer.phone,
    features: features.length || custom ? features : amber ? amberContent.features : everstead ? eversteadContent.features : preset?.features ?? [],
    featureIcons, featureUrls: rows.map(row=>buttonDestination(row.split("|")[1])),
    installments: sold || fields.detail_disable_installments ? "" : text(fields.detail_installments_label) || "Installment payment supported",
    sizesEmpty: text(fields.detail_sizes_empty) || "Contact our team for current plot sizes and prices.",
    sizes: sizes.length || !amber ? sizes : ["250 m²","400 m²","500 m²"], plan: plan ?? (amber ? {url:"/estates/amber-media/plan.webp",alt:"Amber Hills estate layout plan"} : everstead ? eversteadContent.plan : null), deposit:text(fields.detail_deposit), seo:fields,
    tour: buttonDestination(fields.detail_tour_url) || (amber ? "https://youtube.com/shorts/RAckJ5gbLkA" : everstead ? eversteadContent.tour : null),
    gallery: gallery.length || custom ? gallery : everstead ? eversteadContent.gallery : preset?.gallery ?? [],
    prototypes: prototypes.length || custom ? prototypes : amber ? amberContent.prototypes : everstead ? eversteadContent.prototypes : preset?.prototypes ?? [],
    banners: banners.length || custom ? banners : amber ? amberContent.banners : everstead ? eversteadContent.banners : [],
    mapEmbed: validCoordinates ? "https://maps.google.com/maps?q="+encodeURIComponent(pair.join(","))+"&z=15&output=embed" : everstead ? eversteadContent.map : null,
    coordinates: validCoordinates ? pair.join(",") : null,
    action: {label:text(fields.detail_button_label)||(sold?"Browse available estates":"Secure Your Plot"),
      href:actionHref||(sold?"/estates?availability=available#listings":contactHref)},
  };
}

export async function getAboutPage() {
  const { fields, estateFields, aboutFields: about, aboutTitle, aboutIntro } = await readSitePages();
  const [brand, cards, image, members] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readHomepageImage(about.about_page_image), readTeamMembers(fields),
  ]);
  const principles = [
    ["Start with the neighbourhood", "Walk the approach road. Listen at the gate. The journey home matters as much as the rooms inside."],
    ["Read the details", "Ask for the layout, the terms and the documents. A good viewing leaves room for questions."],
    ["Picture an ordinary day", "Notice where the morning light falls, how the kitchen opens up and where everyone would sit outside."],
  ];
  const headline = text(about.about_page_headline) || "Land for your next chapter.";
  const headingSize = text(about.about_page_heading_size);
  return { 
    header: siteHeader(fields, brand, cards), footer: siteFooter(fields),
    team: teamSection(fields, members),
    label: aboutTitle || "About Vestage",
    headline,
    headingSize: ["compact", "standard", "large"].includes(headingSize)
      ? headingSize : headline.length > 55 ? "compact" : headline.length > 30 ? "standard" : "large",
    descriptionSize: text(about.about_page_description_size),
    intro: text(about.about_page_description) || aboutIntro || "Vestage connects buyers and investors with residential estates in Abuja. Explore our portfolio, compare plots and get to know the land before you buy.",
    image: image ?? {url: "/homepage/about-courtyard.webp", alt: "Architectural concept of a tree in a sunlit courtyard", placeholder: true},
    storyTitle: text(about.about_page_story_title) || "Property is personal.",
    story: text(about.about_page_story) || "A floor plan can tell you the size of a room. A visit tells you how it feels. At Vestage Limited, we bring those two perspectives together, from the first look at an estate to a walk through its streets.",
    mission_title: text(about.about_page_mission_title) || "Our mission",
    mission: text(about.about_page_mission) || "Give buyers clear information about estate locations, plot options and purchase terms, from their first question through to acquisition.",
    vision_title: text(about.about_page_vision_title) || "Our vision",
    vision: text(about.about_page_vision) || "A property market where every buyer can make an informed choice about where to live.",
    reasons_intro: text(about.about_page_reasons_intro) || "From the first enquiry to the site visit, these principles guide our work.",
    contact_title: text(about.about_page_contact_title) || "Where would you like to live?",
    contact_copy: text(about.about_page_contact_copy) || "Tell us where you’d like to buy and the plot size you have in mind. Our team can help you compare estates.",
    contactLink: getLink(about.about_page_contact_label, about.about_page_contact_url, {label:"Contact Vestage",href:"/contact#enquiry"}),
    collection: await Promise.all(["courtyard","terraces","inspection"].map(async (name,i) =>
      await readHomepageImage(about[`about_page_photo_${i+1}`]) ?? placeholderImage(name, ["Courtyard residence","Garden terraces","A residential viewing"][i]))),
    principlesTitle: text(about.about_page_principles_title) || "Why choose Vestage",
    principles: principles.map(([title, body], i) => ({
      title: text(about[`about_page_principle_${i + 1}_title`]) || title,
      body: text(about[`about_page_principle_${i + 1}_body`]) || body,
    })),
    link: getLink(about.about_page_button_label, about.about_page_button_url, {label:"Explore our estates", href:"/estates"}),
  };
}

export async function getContactPage() {
  // Use the homepage navigation request independently of the contact page content.
  const {fields,estateFields,company,pageSeo}=await readSitePages();
  const contactFields=pageSeo.contact || {};
  const [brand, cards, image] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readHomepageImage(contactFields.contact_image),
  ]);
  const footer = siteFooter(fields);
  const field = (name: string, fallback = "") => company[name] || text(contactFields["contact_" + name]) || fallback;
  return {
    header: siteHeader(fields, brand, cards), footer, estates: cards.map(({id,title})=>({id,title})),
    image: image ?? { url: "/homepage/vestage-courtyard-at-dusk.webp", alt: "Concept illustration of a landscaped residence at dusk" },
    title: field("title", "Let’s find your place to call home."),
    intro: field("intro", "Ask about a plot, request a price list or come and inspect an estate. Whether you’re ready to buy or just exploring, we’d like to hear from you."),
    formTitle: field("form_title", "Ask about an estate."),
    formIntro: field("form_intro", "Tell us which estate interests you. Discuss payment options or find out when you can inspect the land ."),
    officeTitle: field("office_title", "Visit our office"),
    officeIntro: field("office_intro", "Arrange a time to meet our property team in person."),
    address: field("address"), branch: field("branch"), hours: field("hours"),
    email: field("email", footer.email), phone: field("phone", footer.phone),
  };
}

export async function getServicesPage() {
  const { fields, estateFields, servicesFields: page, servicesTitle, servicesIntro } = await readSitePages();
  const [brand, estates, cards, image] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readServiceCards(fields), readHomepageImage(page.services_page_image),
  ]);
  return {
    header: siteHeader(fields, brand, estates), footer: siteFooter(fields), cards,
    title: servicesTitle || "Property services",
    intro: servicesIntro || "Find land that fits your plans. Compare Abuja estates, look through the layouts and speak with our team about the plots available today.",
    image: image ?? placeholderImage("terraces", "Architectural concept of homes along a landscaped walkway"),
    heading: text(fields.services_headline) || "How we can help",
    cta: text(page.services_page_cta) || "Have an estate in mind?",
    summary: text(page.services_page_summary) || "Tell us which location interests you. We welcome questions about prices, payment terms and public site inspections.",
    link: getLink(page.services_page_label, page.services_page_url, { label: "Ask about an estate", href: "/contact#enquiry" }),
  };
}

export async function getTeamPage() {
  const { fields, estateFields, teamTitle, teamIntro, teamFields } = await readSitePages();
  const [brand, cards, members] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readTeamMembers(fields),
  ]);
  return {
    header: siteHeader(fields, brand, cards), footer: siteFooter(fields), members,
    eyebrow: text(teamFields.team_page_eyebrow) || "Leadership",
    enquiryEyebrow: text(teamFields.team_page_enquiry_eyebrow) || "Estate enquiries",
    enquiryIntro: text(teamFields.team_page_enquiry_intro) || "Compare available plots, ask about prices or arrange a public estate inspection with our property team.",
    callLabel: text(teamFields.team_page_call_label) || "Call now",
    enquiryTitle: text(teamFields.team_page_enquiry_heading) || "Which estate interests you?",
    enquiryLink: getLink(teamFields.team_page_button_label, teamFields.team_page_button_url, { label: "Speak to our team", href: "/contact#enquiry" }),
    title: teamTitle || text(fields.team_headline) || "Meet the Vestage team",
    intro: teamIntro || text(fields.team_summary) || "Get to know the people who can help you compare estate locations, check plot availability and arrange a site inspection.",
  };
}

type Directory = {category: JournalTerm[]; post_tag:JournalTerm[]; months:string[]};
// Older WordPress installations encode filtered term lists with gaps as JSON objects.
function directoryTerms(value: unknown): JournalTerm[] {
  if (!value || typeof value !== "object") return [];
  return Object.values(value).flatMap(term =>
    isRecord(term) && text(term.slug) && text(term.name)
      ? [{ id:Number(term.id), slug:text(term.slug), name:decodeHTML(text(term.name)) }]
      : []);
}

async function journalDirectory():Promise<Directory> {
  const index=await readWordPress("/wp-json/vestage/v1/journal-index");
  if(isRecord(index)){
    return {
      category:directoryTerms(index.category),
      post_tag:directoryTerms(index.post_tag),
      months:Array.isArray(index.months) ? index.months.filter(m=>typeof m==="string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(m)) : [],
    };
  }
  const [category,post_tag]=await Promise.all(["categories","tags"].map(type=>readWordPress("/wp-json/wp/v2/"+type+"?hide_empty=1&per_page=100&_fields=id,name,slug")));
  return {category:directoryTerms(category),post_tag:directoryTerms(post_tag),months:[]};
}

async function archivePage(query:URLSearchParams,page:number) {
  if (!query.size) {
    const [index, results] = await Promise.all([journalDirectory(), readJournal(9, undefined, {page})]);
    return {...results,index};
  }
  const index = await journalDirectory();
  const category=index.category.find(t=>t.slug===query.get("category"));
  const tag=index.post_tag.find(t=>t.slug===query.get("tag"));
  const month=query.get("month") || "";
  if((query.has("category")&&!category)||(query.has("tag")&&!tag)||(month&&!index.months.includes(month)))
    return {index,articles:[],pages:1};
  const results=await readJournal(9,undefined,{page,search:query.get("q")?.slice(0,100),categories:category?.id?.toString(),tags:tag?.id?.toString(),vestage_month:month});
  return {...results,index};
}

export async function getBlogPage(query:URLSearchParams,page:number) {
  const [{site,brand,cards}, archive] = await Promise.all([
    readSitePages().then(async site=>{
      const [brand,cards]=await Promise.all([readBrand(site.fields),readEstateCards(site.estateFields)]);
      return {site,brand,cards};
    }),
    archivePage(query,page).catch(error=>{console.error("Archive unavailable",error);return null;}),
  ]);
  return { header: siteHeader(site.fields, brand, cards), footer: siteFooter(site.fields),
    title: site.journalTitle, summary: site.journalSummary, archive };
}

export async function getJournalArticle(slug: string) {
  if (!slug.trim() || slug.includes("/") || slug==="hello-world") return null;
  const [post] = (await readJournal(1, slug)).articles;
  if (!post || decodeURIComponent(post.href.slice(6)) !== slug) return null;
  const ids=(terms:JournalTerm[])=>terms.map(t=>t.id).filter(Boolean).join(",");
  const related=async (filter:JournalQuery)=> (await readJournal(4,undefined,{exclude:String(post.id),...filter})).articles;
  const [site, tagged, similar, recent, comments] = await Promise.all([
    readSitePages(), post.tags.length?related({tags:ids(post.tags)}).catch(()=>[]):[],
    post.categories.length?related({categories:ids(post.categories)}).catch(()=>[]):[],
    related({}).catch(()=>[]), readComments(post.id).catch(() => null),
  ]);
  const [brand, cards] = await Promise.all([readBrand(site.fields), readEstateCards(site.estateFields)]);
  return {
    post, comments, recent: Array.from(new Map([...tagged,...similar,...recent].map(item=>[item.id,item])).values()).slice(0,3),
    header: siteHeader(site.fields, brand, cards), footer: siteFooter(site.fields),
    newsletter:{button:text(site.fields.newsletter_button)||"Subscribe",notice:text(site.fields.newsletter_notice)||"Confirm your email to receive estate updates."},
  };
}

async function readComments(postId: number) {
  const comments = await readWordPress(
    `/wp-json/wp/v2/comments?post=${postId}&status=approve&per_page=100&orderby=date&order=desc&_fields=id,author_name,content,date`,
  );
  if (!Array.isArray(comments)) throw new Error("Expected WordPress comments");
  return comments.flatMap(comment => {
    if (!isRecord(comment) || typeof comment.id !== "number") return [];
    return [{id:comment.id, name:decodeHTML(text(comment.author_name)), body:plainPostText(comment.content), date:text(comment.date).slice(0,10)}];
  });
}
