export async function requestNewsletter(data: FormData) {
  const response = await fetch("/api/newsletter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: data.get("name"), email: data.get("email"), website: data.get("website") }),
  });
  const { result } = await response.json();
  if (response.ok && result === "accepted") return "accepted";
  if (result === "invalid" || result === "mail" || result === "unavailable") return result;
  return "error";
}
