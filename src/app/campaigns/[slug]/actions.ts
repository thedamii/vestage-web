"use server";

export async function submitEnquiry(slug: string, data: FormData) {
  const value = (key: string) => String(data.get(key) ?? "").trim();
  const name = value("name"), email = value("email"), phone = value("phone"), message = value("message");
  const requestId = value("requestId");
  if (value("website") || !slug || slug.length > 200 || !name || name.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
    phone.length > 40 || message.length > 2000 || !/^[\da-f-]{36}$/i.test(requestId)) {
    return { ok: false, message: "Check your name, email and enquiry details and try again." };
  }
  const base = process.env.WORDPRESS_URL;
  const key = process.env.VESTAGE_LEAD_KEY;
  if (base && key) {
    try {
      const response = await fetch(new URL("/wp-json/vestage/v1/enquiries", base), {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({ slug, name, email, phone, message, requestId, attribution:value("attribution").slice(0,3000) }),
      });
      if (response.ok && (await response.json()).saved === true) {
        return { ok: true, message: "Thank you. Vestage has received your enquiry." };
      }
    } catch { /* Keep the form available for retry if the CMS is unreachable. */ }
  }
  return { ok: false, message: "We couldn’t confirm your enquiry. Please try again or visit our contact page." };
}
