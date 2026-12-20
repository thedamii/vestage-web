import {cmsRead} from "./cms";
import {cache} from "react";

function destination(input:string,fallback:string){
  if(/^(?:\/(?!\/)|#|https:\/\/)/.test(input)&&!/[\s\\]/.test(input))return input;
  return fallback;
}
export const getCampaignHero=cache(async (slug:string)=>{
  const {body}=await cmsRead("/wp-json/wp/v2/campaigns?slug="+encodeURIComponent(slug)+"&per_page=1&_fields=acf,title&acf_format=standard");
  const page=body[0];
  if(!page) return null;
  const fields:Record<string,unknown>=page.acf||{};
  function value(key:string){
    const raw=fields[key];
    return typeof raw==="string"?raw.trim():"";
  }
  function media(key:string){
    const raw=fields[key];
    const item=typeof raw==="object"&&raw?raw as Record<string,string>:{};
    const url=item.url||value(key);
    return /^https:\/\//.test(url)?{url,alt:item.alt||""}:null;
  }
  const estate=value("campaign_estate_slug");
  const sections=[1,2,3].map(n=>{
    const field=(k:string)=>value("campaign_section_"+n+"_"+k);
    return {title:field("title"),eyebrow:field("eyebrow"),text:field("copy"),image:media("campaign_section_"+n+"_image"),
      label:field("button"),url:destination(field("url"),"#enquiry")};
  }).filter(item=>item.title||item.text||item.image);
  return {
    fields,sections,estate,intro:value("campaign_summary"),estateName:value("campaign_estate_name")||"Estate enquiries",
    image:media("campaign_photo"),headline:value("hero_headline")||page.title?.rendered||"Explore the estate",
    summary:value("hero_summary"),
    heroButton:value("campaign_hero_button")||value("campaign_form_heading")||"Enquire now",
    heroUrl:destination(value("campaign_hero_url"),"#enquiry"),
    estateHref:destination(value("campaign_estate_url"),estate?"/estates/"+encodeURIComponent(estate):"/estates"),
    estateLabel:value("campaign_estate_label")||"Explore estate details",
    highlights:value("campaign_highlights").split(/\r?\n/).map(line=>line.trim()).filter(Boolean),
    formHeading:value("campaign_form_heading")||"Ask about this estate",
    formCopy:value("campaign_form_copy")||"Ask our team for plot availability, prices or an inspection.",
    button:value("campaign_button")||"Send my enquiry",
    labels:Object.fromEntries(["name","email","phone","message","notice","success"].map(key=>[key,value("campaign_"+key+"_label")]))
  };
});
