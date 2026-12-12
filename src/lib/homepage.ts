import eversteadContent from "./everstead-ii.json";
import amberContent from "./amber-hills.json";
import { decodeHTML } from "entities";
import { estateCatalog, type EstateMedia } from "./estate-catalog";

type CmsImage = {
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

async function readWordPress(path: string): Promise<unknown> {
  const baseUrl = process.env.WORDPRESS_URL;

  if (!baseUrl) {
    throw new Error("Set WORDPRESS_URL in .env.local.");
  }

  const response = await fetch(new URL(path, baseUrl), {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`WordPress returned HTTP ${response.status} for ${path}.`);
  }

  return response.json();
}

async function getImage(id: unknown): Promise<CmsImage | null> {
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return null;
  }

  const media = await readWordPress(
    `/wp-json/wp/v2/media/${id}?_fields=source_url,alt_text`,
  );

  if (!isRecord(media) || !text(media.source_url)) {
    throw new Error(`WordPress media item ${id} is missing its image URL.`);
  }

  return { url: text(media.source_url), alt: text(media.alt_text) };
}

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

async function readSitePages(extraPage?: "about" | "contact" | "services" | "team") {
  const defaults = {
    fields: {} as Record<string, unknown>,
    estateFields: {} as Record<string, unknown>,
    aboutFields: {} as Record<string, unknown>,
    servicesFields: {} as Record<string, unknown>,
    teamFields: {} as Record<string, unknown>,
    teamTitle: "",
    teamIntro: "",
    servicesTitle: "",
    servicesIntro: "",
    contactFields: {} as Record<string, unknown>,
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
      `/wp-json/wp/v2/pages?slug=home,journal,estates${extraPage ? "," + extraPage : ""}&per_page=6&_fields=id,slug,acf,title,excerpt,content`,
    );
    if (!Array.isArray(pages)) return defaults;
    const team = pages.find(page => page?.slug === "team");
    const services = pages.find(page => page?.slug === "services");
    const contact = pages.find(page => page?.slug === "contact");
    const about = pages.find(page => page?.slug === "about");
    const home = pages.find(page => page?.slug === "home");
    const journal = pages.find(page => page?.slug === "journal");
    const estates = pages.find(page => page?.slug === "estates");
    const fields = isRecord(home?.acf) ? home.acf : defaults.fields;
    // Older installations still expose the portfolio group on Home until it is reassigned.
    const estateFields = isRecord(estates?.acf) && Object.keys(estates.acf).some(name => /^(estate_|portfolio_)/.test(name))
      ? estates.acf : fields;
    return {
      fields, estateFields,
      aboutFields: isRecord(about?.acf) ? about.acf : defaults.aboutFields,
      teamFields: isRecord(team?.acf) ? team.acf : defaults.teamFields,
      teamTitle: plainPostText(team?.title),
      teamIntro: pageIntroduction(team),
      servicesTitle: plainPostText(services?.title),
      servicesIntro: pageIntroduction(services),
      servicesFields: isRecord(services?.acf) ? services.acf : defaults.servicesFields,
      contactFields: isRecord(contact?.acf) ? contact.acf : defaults.contactFields,
      aboutTitle: plainPostText(about?.title),
      aboutIntro: pageIntroduction(about),
      portfolioPageId: typeof estates?.id === "number" ? estates.id : 0,
      portfolioTitle: estates ? plainPostText(estates.title) : text(fields.estates_headline),
      portfolioSummary: estates ? pageIntroduction(estates) : text(fields.estates_summary),
      journalTitle: plainPostText(journal?.title) || defaults.journalTitle,
      journalSummary: pageIntroduction(journal) || defaults.journalSummary,
    };
  } catch (error) {
    console.error("Could not load the WordPress pages.", error);
    return defaults;
  }
}

async function readHomepageImage(id: unknown): Promise<CmsImage | null> {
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

type JournalTerm = { slug: string; name: string };

function journalTerms(embedded: Record<string, unknown>, taxonomy: string): JournalTerm[] {
  const terms = embedded["wp:term"];
  return Array.isArray(terms) ? terms.flat().flatMap(term =>
    term?.taxonomy === taxonomy && text(term.slug) ? [{slug: text(term.slug), name: decodeHTML(text(term.name))}] : []
  ) : [];
}

async function readJournal(limit = Infinity) {
  const articles = [];
  let page = 1;
  let pages = 1;
  do {
    const url = new URL("/wp-json/wp/v2/posts", process.env.WORDPRESS_URL);
    url.search = new URLSearchParams({status:"publish", per_page:String(Math.min(limit, 100)), page:String(page),
      orderby:"date", order:"desc", _embed:"author,wp:term,wp:featuredmedia",
      _fields:"id,date,link,title,excerpt,content,_links,_embedded"}).toString();
    const response = await fetch(url, {cache:"no-store", signal:AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error("WordPress posts returned HTTP " + response.status);
    pages = Number(response.headers.get("X-WP-TotalPages") || 1);
    const posts = await response.json();
    if (!Array.isArray(posts)) throw new Error("Expected a WordPress post list");
    articles.push(...posts.flatMap((post: unknown) => {
      if (!isRecord(post) || typeof post.id !== "number") return [];
      const href = buttonDestination(post.link);
      if (!href || (isRecord(post.excerpt) && post.excerpt.protected)) return [];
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
        id: post.id, title: plainPostText(post.title) || "Untitled article", href,
        excerpt: plainPostText(post.excerpt), date: text(post.date).slice(0, 10), image,
        categories, tags, category: categories[0]?.name || "", author: decodeHTML(text(author?.name)),
        minutes: body ? Math.ceil(body.split(/\s+/).length / 220) : null,
      }];
    }));
    page++;
  } while (page <= pages && articles.length < limit);
  return articles.slice(0,limit);
}

async function getLatestPosts(): Promise<JournalPost[]> {
  if (!process.env.WORDPRESS_URL) return [];
  try { return await readJournal(3); }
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

const propertyPreviews = [
  {
    key: "courtyard",
    title: "The courtyard residence",
    summary: "Shaded living spaces open onto a private planted court.",
    image: "/homepage/courtyard-placeholder.webp",
    alt: "Concept photograph of a limestone courtyard house with a shaded loggia",
  },
  {
    key: "terraces",
    title: "The garden terraces",
    summary: "A row of homes set along a shared garden walk.",
    image: "/homepage/terraces-placeholder.webp",
    alt: "Concept photograph of terraced houses beside a landscaped footpath",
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

export async function getSiteBrand() {
  const { fields } = await readSitePages();
  return readBrand(fields);
}

type Availability = "available" | "sold-out" | "unspecified";

function estateAvailability(selection: unknown, status: string): Availability {
  if (selection === "available" || selection === "sold-out" || selection === "unspecified") return selection;
  const label = status.trim().toLowerCase();
  if (["sold out", "sold-out", "fully sold", "fully subscribed"].includes(label)) return "sold-out";
  if (["available", "selling", "now selling", "selling fast", "on sale", "open for sale"].includes(label)) return "available";
  return "unspecified";
}

function readEstateCards(fields: Record<string, unknown>) {
  const usedIds = new Set<string>();
  return Promise.all(estateCatalog.map(async (preview, index) => {
    const prefix = `estate_${index + 1}_`;
    const title = text(fields[prefix + "title"]);
    const requestedId = text(fields[prefix + "slug"]);
    const validId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(requestedId)
      && !usedIds.has(requestedId) && !estateCatalog.some(other => other !== preview && other.id === requestedId);
    const id = validId ? requestedId : preview.id;
    usedIds.add(id);
    const usePreset = id === preview.id && (!preview.concept || !title || title === preview.title || requestedId === preview.id);
    const status = text(fields[prefix + "status"]);
    const choice = fields[prefix + "availability"];
    const availability = usePreset && !status && (!choice || choice === "auto")
      ? preview.availability : estateAvailability(choice, status);
    const availabilityLabel = { available: "Available", "sold-out": "Sold out", unspecified: "" }[availability];
    const detailHref = "/estate-details?id=" + id;
    return {
      number: index + 1, id, detailHref, usePreset, concept: usePreset && Boolean(preview.concept),
      availability,
      title: title || preview.title,
      summary: text(fields[prefix + "summary"]) || (usePreset ? preview.summary : ""),
      image: await readHomepageImage(fields[prefix + "image"]) ?? (usePreset ? preview.cover : null),
      status: (choice && choice !== "auto" && estateAvailability("auto", status) !== availability ? "" : status) || availabilityLabel,
      type: text(fields[prefix + "type"]) || (usePreset ? preview.type : ""),
      area: text(fields[prefix + "area"]),
      tenure: text(fields[prefix + "tenure"]),
      location: text(fields[prefix + "location"]) || (usePreset ? preview.location || "" : ""),
      link: getLink(fields[prefix + "button_label"], fields[prefix + "button_url"], {
        label: "View estate", href: detailHref,
      }),
    };
  }));
}

function siteHeader(fields: Record<string, unknown>, brand: Awaited<ReturnType<typeof readBrand>>, estateCards: Awaited<ReturnType<typeof readEstateCards>>) {
  return {
    ...brand,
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
    estateLinks: estateCards.map((card, i) => ({
      label: card.title,
      summary: card.summary,
      image: card.image?.url,
      status: card.status,
      href: buttonDestination(fields[`nav_estate_${i + 1}_url`]) || card.detailHref,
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
    summary: text(fields.footer_summary) || "Residential property, estate planning and a more considered approach to finding a home.",
    estatesLabel: text(fields.footer_estates_label) || "Estates",
    companyLabel: text(fields.footer_company_label) || "Company",
    quickLabel: text(fields.footer_quick_label) || "Quick links",
    quickLinks: [
      ["Browse estates", "/estates"], ["Journal & insights", "/blog"],
      ["Ask about a plot", "/contact#enquiry"], ["Our approach", "#approach"],
    ].map(([label, href], i) => getLink(fields[`footer_quick_${i + 1}_label`], fields[`footer_quick_${i + 1}_url`], { label, href })),
    socials: ["Facebook", "Instagram", "LinkedIn"].flatMap(label => {
      const href = buttonDestination(fields[`footer_${label.toLowerCase()}_url`]);
      return href ? [{ label, href }] : [];
    }),
    company: text(fields.footer_company) || "Vestage Limited",
    email: text(fields.footer_email),
    phone: text(fields.footer_phone),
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

export async function getHomepage() {
  const [{ fields, estateFields, journalTitle, journalSummary }, posts] = await Promise.all([readSitePages(), getLatestPosts()]);
  const [brand, slides, introImage, aboutImage, inspectionImage, properties, serviceCards, estateCards, members] = await Promise.all([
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
    readHomepageImage(fields.inspection_image),
    Promise.all(propertyPreviews.map(async (preview, index) => {
      const prefix = `property_${index + 1}_`;
      const image = await readHomepageImage(fields[prefix + "image"]);
      return {
        key: preview.key,
        title: text(fields[prefix + "title"]) || preview.title,
        summary: text(fields[prefix + "summary"]) || preview.summary,
        image: image ?? { url: preview.image, alt: preview.alt, placeholder: true },
        button: getLink(fields[prefix + "button_label"], fields[prefix + "button_url"]),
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
    collection: {
      headline: text(fields.collection_headline) || "Residential collection",
      summary: text(fields.collection_summary) ||
        "Explore two ways of living, from a private courtyard to a shared garden.",
      properties,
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
    },
    estates: {
      headline: text(fields.estates_headline) || "Our estates",
      summary: text(fields.estates_summary) || "Explore estate layouts and find the setting that suits your plans.",
      link: getLink(fields.estates_button_label, fields.estates_button_url, { label: "View full portfolio", href: "/estates" }),
      cards: estateCards,
    },
    team: {
      headline: text(fields.team_headline) || "Our team",
      summary: text(fields.team_summary) || "Find the right person for questions about properties, estate plans and site visits.",
      link: getLink(fields.team_button_label, fields.team_button_url, { label: "View full team", href: "/team" }),
      members,
    },
    inspection: {
      eyebrow: text(fields.inspection_eyebrow) || "Site inspections",
      headline: text(fields.inspection_headline) || "Come and explore our estates.",
      summary: text(fields.inspection_summary) ||
        "Public enquiries and site inspections are welcome. Tell us which estate interests you and we’ll share directions and inspection times.",
      image: inspectionImage ?? {
        url: "/homepage/inspection-placeholder.webp",
        alt: "Illustrative property viewing on a shaded garden terrace",
        placeholder: true,
      },
      button: getLink(fields.inspection_button_label, fields.inspection_button_url, {
        label: "Ask about inspections",
        href: "/contact#enquiry",
      }),
    },
    faq: {
      headline: text(fields.faq_headline) || "Frequently Asked Questions",
      summary: text(fields.faq_summary) ||
        "Find out how to check availability, inspect an estate and review the purchase details.",
      items: viewingQuestions.map((item, index) => ({
        question: text(fields[`faq_question_${index + 1}`]) || item.question,
        answer: text(fields[`faq_answer_${index + 1}`]) || item.answer,
      })),
    },
    visit: {
      headline: text(fields.visit_headline) || "Which estate interests you?",
      summary: text(fields.visit_summary) || "Ask about prices, plot availability or an inspection. You’re welcome to reach out at any stage of your search.",
      button: getLink(fields.visit_button_label, fields.visit_button_url,
        { label: "Send an estate enquiry", href: "/contact#enquiry" }),
    },
    footer: siteFooter(fields),
  };
}

export async function getEstatesPortfolio() {
  const { fields: homeFields, estateFields: fields, portfolioTitle, portfolioSummary, portfolioPageId } = await readSitePages();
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
    cards, portfolioPageId, header: siteHeader(homeFields, brand, cards), footer: siteFooter(homeFields),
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
    }
  }
  const [hero, plan, gallery, prototypes, banners] = await Promise.all([
    readHomepageImage(fields.detail_hero_image), readHomepageImage(fields.detail_plan_image),
    detailImages(fields, "detail_gallery_", 12), detailImages(fields, "detail_prototype_", 6),
    detailImages(fields, "detail_banner_", 3),
  ]);
  const heroImage: EstateMedia = hero ?? preset?.heroMark ?? card.image ?? placeholderImage("terraces", "Illustrative terrace homes");
  const coordinates = text(fields.detail_coordinates);
  const pair = coordinates.split(",").map(part => part.trim());
  const validCoordinates = pair.length === 2 && pair.every(part => /^-?\d+(\.\d+)?$/.test(part))
    && Math.abs(Number(pair[0])) <= 90 && Math.abs(Number(pair[1])) <= 180;
  const features = lines(fields.detail_features);
  const sizes = lines(fields.detail_sizes);
  const everstead = id === "everstead-estate-ii";
  const amber = id === "amber-hills";
  const sold = card.availability === "sold-out";
  return {
    headings: {
      about: text(fields.detail_about_heading) || "About " + card.title,
      features: text(fields.detail_features_heading) || "Estate features",
      sizes: text(fields.detail_sizes_heading) || "Plot sizes",
      plan: text(fields.detail_plan_heading) || "Estate plans",
      tour: text(fields.detail_tour_heading) || "Video tour",
      gallery: text(fields.detail_gallery_heading) || "Photo gallery",
      prototypes: text(fields.detail_prototypes_heading) || "Architectural prototypes",
      banners: text(fields.detail_banners_heading) || "Social media banners",
      map: text(fields.detail_map_heading) || "Map coordinates",
    },
    card, portfolio, heroImage, showHeroMark: !hero && Boolean(preset?.heroMark),
    paragraphs: paragraphs.length ? paragraphs : [amber ? "Behind NAF Valley in Abuja’s Asokoro Extension, Amber Hills brings homes, shops and leisure spaces together across fourteen hectares. The estate includes gardens, a children’s playground, a gym and places of worship." : everstead ? "Behind Harmony Hills in Katampe Extension, Everstead Phase II brings residential and commercial plots together on a hillside overlooking Abuja. The community includes green spaces, a worship centre, shops, a clinic and a gym." : card.summary].filter(Boolean),
    note: text(fields.detail_note), price: text(fields.detail_price), priceNote: text(fields.detail_price_note),
    payment: text(fields.detail_payment), phone: text(fields.detail_phone) || portfolio.footer.phone,
    features: features.length ? features : amber ? amberContent.features : everstead ? eversteadContent.features : preset?.features ?? [],
    sizes: sizes.length ? sizes : everstead ? eversteadContent.sizes : preset?.sizes ?? [], plan,
    tour: buttonDestination(fields.detail_tour_url),
    gallery: gallery.length ? gallery : everstead ? eversteadContent.gallery : preset?.gallery ?? [],
    prototypes: prototypes.length ? prototypes : amber ? amberContent.prototypes : everstead ? eversteadContent.prototypes : preset?.prototypes ?? [], banners,
    coordinates: validCoordinates ? pair.join(",") : null,
    action: getLink(fields.detail_button_label, fields.detail_button_url, sold
      ? { label: "Browse available estates", href: "/estates?availability=available#listings" }
      : { label: "Enquire about this estate", href: "/contact#enquiry" }),
  };
}

export async function getAboutPage() {
  const { fields, estateFields, aboutFields: about, aboutTitle, aboutIntro } = await readSitePages("about");
  const [brand, cards, image] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readHomepageImage(about.about_page_image),
  ]);
  const principles = [
    ["Start with the neighbourhood", "Walk the approach road. Listen at the gate. The journey home matters as much as the rooms inside."],
    ["Read the details", "Ask for the layout, the terms and the documents. A good viewing leaves room for questions."],
    ["Picture an ordinary day", "Notice where the morning light falls, how the kitchen opens up and where everyone would sit outside."],
  ];
  return { 
    header: siteHeader(fields, brand, cards), footer: siteFooter(fields),
    label: aboutTitle || "About Vestage",
    headline: text(about.about_page_headline) || "Land for your next chapter.",
    intro: aboutIntro || "Vestage connects buyers and investors with residential estates in Abuja. Explore our portfolio, compare plots and get to know the land before you buy.",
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
  const { fields, estateFields, contactFields } = await readSitePages("contact");
  const [brand, cards, image] = await Promise.all([
    readBrand(fields), readEstateCards(estateFields), readHomepageImage(contactFields.contact_image),
  ]);
  const footer = siteFooter(fields);
  const field = (name: string, fallback = "") => text(contactFields["contact_" + name]) || fallback;
  return {
    header: siteHeader(fields, brand, cards), footer, estates: cards.map(card => card.title),
    image: image ?? { url: "/homepage/vestage-courtyard-at-dusk.webp", alt: "Concept illustration of a landscaped residence at dusk" },
    title: field("title", "Let’s find your place to call home."),
    intro: field("intro", "Ask about a plot, request a price list or come and inspect an estate. Whether you’re ready to buy or just exploring, we’d like to hear from you."),
    formTitle: field("form_title", "Ask about an estate."),
    formIntro: field("form_intro", "Tell us which estate interests you. Ask for a brochure, check payment options or find out when you can inspect the land."),
    officeTitle: field("office_title", "Visit our office"),
    officeIntro: field("office_intro", "Arrange a time to meet our property team in person."),
    address: field("address"), branch: field("branch"), hours: field("hours"),
    email: field("email", footer.email), phone: field("phone", footer.phone),
  };
}

export async function getServicesPage() {
  const { fields, estateFields, servicesFields: page, servicesTitle, servicesIntro } = await readSitePages("services");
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
  const { fields, estateFields, teamTitle, teamIntro, teamFields } = await readSitePages("team");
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

export async function getBlogPage() {
  const [site, archive] = await Promise.all([
    readSitePages(), readJournal().catch(() => null),
  ]);
  const [brand, cards] = await Promise.all([readBrand(site.fields), readEstateCards(site.estateFields)]);
  return { header: siteHeader(site.fields, brand, cards), footer: siteFooter(site.fields),
    title: site.journalTitle, summary: site.journalSummary, archive };
}
