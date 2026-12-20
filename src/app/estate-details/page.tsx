import {Suspense} from "react";
import {notFound,permanentRedirect} from "next/navigation";

async function Legacy({searchParams}:PageProps<"/estate-details">){
  const {id,...rest}=await searchParams;
  if(typeof id!=="string"||!/^[a-z0-9-]+$/.test(id)) notFound();
  const query=new URLSearchParams();
  for(const [key,value] of Object.entries(rest)) if(typeof value==="string") query.set(key,value);
  return permanentRedirect("/estates/"+id+(query.size?"?"+query:""));
}
export default function Page(props:PageProps<"/estate-details">){
  return <Suspense fallback={null}><Legacy {...props}/></Suspense>;
}
