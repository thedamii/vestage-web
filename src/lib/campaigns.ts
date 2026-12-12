function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function getCampaignHero(
  slug: string,
) {
  const baseUrl = process.env.WORDPRESS_URL;

  if (!baseUrl) {
    throw new Error("Set WORDPRESS_URL in .env.local and restart Next.js.");
  }

  const url = new URL("/wp-json/wp/v2/campaigns", baseUrl);
  url.searchParams.set("slug", slug);
  url.searchParams.set("per_page", "1");
  url.searchParams.set("_fields", "acf");
  url.searchParams.set("acf_format", "standard");

  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`WordPress returned HTTP ${response.status} for campaigns.`);
  }

  const campaigns: unknown = await response.json();

  if (!Array.isArray(campaigns)) {
    throw new Error("Expected a list of campaigns from WordPress.");
  }

  if (campaigns.length === 0) return null;

  const campaign: unknown = campaigns[0];
  const fields = isRecord(campaign) ? campaign.acf : undefined;

  if (
    !isRecord(fields) ||
    typeof fields.hero_headline !== "string" ||
    !fields.hero_headline.trim()
  ) {
    throw new Error("The campaign is missing its ACF hero_headline.");
  }

  const value = (name: string) => typeof fields[name] === "string" ? fields[name].trim() : "";
  const media = fields.campaign_photo;
  const photo = isRecord(media) ? media.url : media;
  const estate = value("campaign_estate_slug");
  return {
    estateName: value("campaign_estate_name") || "Estate enquiries",
    image: typeof photo === "string" && /^https?:\/\//.test(photo) ? photo : "",
    alt: isRecord(media) && typeof media.alt === "string" ? media.alt : "",
    estateHref: estate ? "/estate-details?id=" + encodeURIComponent(estate) : "/estates",
    highlights: value("campaign_highlights").split(/\r?\n/).map(line => line.trim()).filter(Boolean),
    formHeading: value("campaign_form_heading") || "Ask about this estate",
    formCopy: value("campaign_form_copy") || "Get the latest plot availability, prices or inspection details from the Vestage team.",
    button: value("campaign_button") || "Send my enquiry",
    headline: fields.hero_headline.trim(),
    summary: typeof fields.hero_summary === "string" ? fields.hero_summary : "",
  };
}