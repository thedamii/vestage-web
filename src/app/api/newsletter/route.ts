// Keep submissions independent of the homepage's media and journal requests.
export async function POST(request: Request) {
  const invalid = () => Response.json({ result: "invalid" }, { status: 400 });
  if (request.headers.get("sec-fetch-site") === "cross-site") return invalid();
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return invalid();
  const data = await request.json().catch(() => null);
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  const email = typeof data?.email === "string" ? data.email.trim() : "";
  if (data?.website || !name || name.length > 120 || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return invalid();

  const key = process.env.VESTAGE_LEAD_KEY;
  const base = process.env.WORDPRESS_URL;
  const fail = (reason: string, result = "unavailable") => {
    console.error("[newsletter]", reason);
    return Response.json({ result }, { status: 503 });
  };
  if (!base || !key || key.length < 32) return fail("Missing WordPress URL or lead key");
  try {
    const url = new URL("/wp-json/vestage/v1/newsletter", base);
    if (url.protocol !== "https:") return fail("WordPress requires HTTPS");
    const response = await fetch(url, {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(40000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ name, email }),
    });
    const body = await response.json().catch(() => null);
    if (response.ok && body?.accepted === true) return Response.json({ result: "accepted" });
    if (response.status === 400 && body?.code === "invalid") return invalid();
    const code = typeof body?.code === "string" && /^[a-z0-9_-]{1,60}$/i.test(body.code) ? body.code : "unexpected_response";
    return fail(`WordPress HTTP ${response.status} (${code})`, code === "newsletter_mail_failed" ? "mail" : "unavailable");
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined;
    const code = cause && typeof cause === "object" && "code" in cause ? cause.code : "connection";
    return fail(`WordPress fetch failed (${error instanceof Error ? error.name : "error"}, ${code})`, "network");
  }
}
