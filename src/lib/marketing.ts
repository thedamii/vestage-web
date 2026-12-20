const keys=["utm_source","utm_medium","utm_campaign","utm_content","utm_term","gclid","fbclid","msclkid"];
export function attribution(){
  const query=new URLSearchParams(location.search);
  const data:Record<string,string>={};
  for(const key of keys){
    const value=query.get(key);
    if(value && /^[\w. ~+-]{1,150}$/.test(value)) data[key]=value;
  }
  let referrer="";
  if(document.referrer){
    const url=new URL(document.referrer);
    referrer=url.origin===location.origin?url.pathname:url.hostname;
  }
  const first={landing:location.pathname,source:data.utm_source|| (data.gclid?"google":data.fbclid?"facebook":data.msclkid?"bing":referrer&&!referrer.startsWith("/")?referrer:"direct"),...data};
  try{
    const stored=sessionStorage.getItem("vestage-source");
    if(!stored||Object.keys(data).length) sessionStorage.setItem("vestage-source",JSON.stringify(first));
    return {...JSON.parse(sessionStorage.getItem("vestage-source")||"{}"),referrer,page:location.pathname};
  } catch { return {...first,referrer,page:location.pathname}; }
}

export function track(event:string,details:Record<string,string>={}){
  window.dispatchEvent(new CustomEvent("vestage-event",{detail:{event,...details}}));
}
