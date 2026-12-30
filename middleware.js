// SearchGames on searchgames.app (Vercel Routing Middleware). Static files win over vercel.json
// rewrites, so host-based rewrites happen here: "/" is the wheel, "/g/<id>/" a saved design.
export const config = { matcher: ['/', '/g/:path*'] };

export default function middleware(request) {
  const host = (request.headers.get('host') || '').toLowerCase();
  if (host === 'searchgames.app' || host === 'www.searchgames.app') {
    const u = new URL(request.url);
    const url = new URL(u.pathname.startsWith('/g/') ? '/play/g/' : '/play/', request.url);
    return new Response(null, { headers: { 'x-middleware-rewrite': url.toString() } });
  }
}
