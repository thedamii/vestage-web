import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

export async function POST(request:Request) {
  const secret=process.env.VESTAGE_REVALIDATE_KEY;
  const token=Buffer.from(request.headers.get("authorization")||"");
  const expected=Buffer.from("Bearer "+secret);
  if(!secret || secret.length<32 || token.length!==expected.length || !timingSafeEqual(token,expected))
    return new Response(null,{status:403});
  revalidateTag("vestage-content",{expire:0});
  return Response.json({refreshed:true});
}
