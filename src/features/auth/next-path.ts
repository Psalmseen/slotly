/**
 * Where to go after signing in. Only the booking pages are allowed, so a crafted `?next=`
 * cannot send someone to another site.
 */
export function safeNext(search: string) {
  const next = new URLSearchParams(search).get("next");
  if (!next) return "/dashboard";
  const url = new URL(next, "http://local.invalid");
  const isBooking = url.pathname === "/book" || url.pathname.startsWith("/book/");
  return url.origin === "http://local.invalid" && isBooking
    ? `${url.pathname}${url.search}`
    : "/dashboard";
}
