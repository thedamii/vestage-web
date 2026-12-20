"use server";

export async function publishComment(postId:number, data:FormData) {
  const base = process.env.WORDPRESS_URL;
  const author = String(data.get("author") ?? "").trim();
  const email = String(data.get("email") ?? "").trim();
  const comment = String(data.get("comment") ?? "").trim();
  if (!base || !Number.isSafeInteger(postId) || postId < 1 || !author || author.length > 100 ||
      !comment || comment.length > 3000 || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;

  // WordPress redirects successful native comment submissions to the comment anchor.
  const response = await fetch(new URL("/wp-comments-post.php",base), {
    method:"POST", redirect:"manual", signal:AbortSignal.timeout(10000),
    body:new URLSearchParams({comment_post_ID:String(postId),author,email,comment}),
  });
  return [302,303].includes(response.status) && /#comment-\d+$/.test(response.headers.get("location") ?? "");
}
