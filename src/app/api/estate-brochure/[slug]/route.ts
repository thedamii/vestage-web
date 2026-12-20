export async function POST(request: Request, {params}: RouteContext<"/api/estate-brochure/[slug]">) {
  const {slug}=await params;
  const invalid=()=>Response.json({sent:false},{status:400});
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length>200 ||
     !request.headers.get("content-type")?.startsWith("application/json")) return invalid();
  const input=await request.json().catch(()=>null);
  const name=typeof input?.name==="string" ? input.name.trim() : "";
  const email=typeof input?.email==="string" ? input.email.trim() : "";
  if(!name || name.length>120 || /[\r\n]/.test(name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
     || email.length>254 || input.website) return invalid();

  const base=process.env.WORDPRESS_URL;
  const key=process.env.VESTAGE_LEAD_KEY;
  const unavailable=()=>Response.json({sent:false},{status:503});
  if(!base?.startsWith("https://") || !key || key.length<32) return unavailable();
  try {
    const response=await fetch(new URL("/wp-json/vestage/v1/brochure",base),{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000),
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
      body:JSON.stringify({slug,name,email,attribution:JSON.stringify(input.attribution||{}).slice(0,3000)}),
    });
    if(response.status===429) return Response.json({sent:false},{status:429});
    if(response.ok) {
      const receipt=await response.json();
      if(receipt.sent===true) return Response.json({sent:true});
      if(receipt.followUp===true) return Response.json({sent:false,followUp:true});
    }
  } catch { /* Do not expose mail or CRM errors to the visitor. */ }
  return unavailable();
}
