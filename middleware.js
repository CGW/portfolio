// SearchGames routing (Vercel Routing Middleware). Static files win over vercel.json rewrites, so rewrites
// happen here: "/" on searchgames.app is the designer; "/g/<id>/" is a saved design on any host.
export const config = { matcher: ['/', '/g/:path*'] };

export default function middleware(request) {
  const host = (request.headers.get('host') || '').toLowerCase();
  const u = new URL(request.url);
  const sg = host === 'searchgames.app' || host === 'www.searchgames.app';
  if (u.pathname.startsWith('/g/')) {
    return new Response(null, { headers: { 'x-middleware-rewrite': new URL('/play/g/', request.url).toString() } });
  }
  if (sg) {
    return new Response(null, { headers: { 'x-middleware-rewrite': new URL('/play/', request.url).toString() } });
  }
}
