// Serve the Search Games home at the root of searchgames.app (Vercel Routing Middleware).
// Static files win over vercel.json rewrites for "/", so the host-based rewrite happens here.
export const config = { matcher: '/' };

export default function middleware(request) {
  const host = (request.headers.get('host') || '').toLowerCase();
  if (host === 'searchgames.app' || host === 'www.searchgames.app') {
    const url = new URL('/search-measurement/home/', request.url);
    return new Response(null, { headers: { 'x-middleware-rewrite': url.toString() } });
  }
}
