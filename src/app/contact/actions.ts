"use server";

export async function sendContact(data: FormData, requestId: string) {
  const read = (field: string) => String(data.get(field) ?? "").trim();
  const first = read("first"), last = read("last"), email = read("email");
  const phone = read("phone"), estate = read("estate"), message = read("message");
  if (read("website") || !first || !last || first.length > 80 || last.length > 80 ||
      !estate || estate.length > 200 || message.length > 2000 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
      !/^[+()0-9 .-]{7,40}$/.test(phone) || phone.replace(/\D/g, "").length < 7 ||
      typeof requestId !== "string" || !/^[a-f0-9-]{36}$/i.test(requestId)) {
    return "Please check your name, email, phone number and estate.";
  }
  const kind=read("kind");
  if(!["Site inspection","Property enquiry","General enquiry","Payment options"].includes(kind)) return "Choose an enquiry type.";
  const attribution=read("attribution").slice(0,3000);
  const base = process.env.WORDPRESS_URL;
  const key = process.env.VESTAGE_LEAD_KEY;
  if (base && key && key.length >= 32) {
    try {
      const url = new URL("/wp-json/vestage/v1/contact", base);
      if (url.protocol !== "https:") throw new Error("HTTPS required");
      const result = await fetch(url, {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({ first, last, email, phone, estate, message, requestId, kind, attribution }),
      });
      if (result.ok && (await result.json()).saved === true) return null;
    } catch { /* Preserve the enquiry for retry. */ }
  }
  return "We couldn’t confirm delivery. Please retry or contact our team directly.";
}
