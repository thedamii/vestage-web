import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";

const read = file=>readFileSync(new URL("../"+file,import.meta.url),"utf8");
const window={};
runInNewContext(read("wordpress/vestage-cms-manager/order.js"),{window});
const sections=window.vestageSections;
const index=name=>sections.findIndex(section=>section.matches.test(name));

test("All shipped editable controls have a section",()=>{
  for(const file of ["homepage-imports/vestage-home-full","about-page","vestage-cms-manager/about-hero","services-page","contact-page","team-page","campaign-landing","campaign-promo","vestage-estates/seo","vestage-estates-full-1.7"]){
    for(const group of JSON.parse(read("wordpress/"+file+".json"))){
      assert.ok(group.key.startsWith("group_vestage_"));
      for(const field of group.fields){
        if(field.type==="tab") continue;
        assert.ok(field.name && index(field.name)>=0,field.key);
      }
    }
  }
});

// Match actual render landmarks to representative field names. A reordered
// component must be reflected in order.js before a release.
const pages={
  "page":[["<HomepageHeader","menu_home_label"],["<HomepageHero","slider_welcome"],['id="about"',"intro_image"],["<HomepageAbout","about_feature_image"],["<ServiceCarousel","highlight_1_title"],['id="approach"',"approach_headline"],["<Services ","services_headline"],["<Estates ","estates_headline"],["<Acquisition ","acquisition_title"],["<Figures ","figure_1_label"],["<Team ","team_headline"],["<Testimonials ","reviews_headline"],["<Journal ","journal_eyebrow"],['id="buyer-questions"',"faq_headline"],["<Newsletter ","newsletter_title"],["<HomepageFooter","footer_summary"]],
  "about/page":[["s.hero}","about_page_image"],["s.story}","about_page_story"],["s.purpose}","about_page_mission"],["s.principles}","about_page_reasons_intro"],["s.contact}","about_page_contact_title"]],
  "services/page":[["s.hero}","services_page_image"],["s.enquiry}","services_page_cta"]],
  "team/page":[["s.intro}","team_page_eyebrow"],["s.enquiry}","team_page_enquiry_intro"]],
  "contact/page":[["s.hero}","contact_image"],["s.enquiry}","contact_form_title"],["s.office}","contact_address"]],
  "estates/page":[["styles.hero}","portfolio_image"],["<PortfolioListings","portfolio_filter_all_label"],["<AcquisitionProcess","portfolio_process_title"],["styles.enquiry}","portfolio_enquiry_title"]],
  "estate-details/listing":[["styles.hero}","detail_hero_image"],["<EstateSummary ","detail_price"],["title={estate.headings.about}","detail_overview"],["title={estate.headings.features}","detail_features"],["styles.plotOptions}","detail_sizes"],["title={estate.headings.prototypes}","detail_prototype_1"],["<MediaSwitcher","detail_gallery_1"],["title={estate.headings.map}","detail_coordinates"],["<EnquiryCard ","detail_phone"],["<Acquisition ","detail_process_heading"]],
  "campaigns/[slug]/page":[["s.hero}","campaign_photo"],["page.sections.map","campaign_section_1_title"],["<Enquiry ","campaign_button"]]
};
for(const [path,pairs] of Object.entries(pages)) test(path+" follows the rendered sections",()=>{
  const source=read("src/app/"+path+".tsx");
  for(const [marker,name] of pairs){
    assert.ok(source.includes(marker),marker);
    assert.ok(index(name)>=0,name);
  }
  assert.deepEqual([...pairs].sort(([a],[b])=>source.indexOf(a)-source.indexOf(b)),[...pairs].sort((a,b)=>index(a[1])-index(b[1])));
});
