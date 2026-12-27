// Public demo guard (NEXT_PUBLIC_DEMO_MODE=1): closes the parts of the app that change the server for everyone
// or run programs on it. Running on your own computer, this does nothing.
// - the Mnemonic plugin: one SQLite database that every visitor would share
// - switching skills/plugins on or off, and the one-click installs (pip, winget)
// - server-side Python Manim renders (the tutor's manim-web scenes run in the visitor's browser instead)
import { NextResponse, type NextRequest } from 'next/server';

const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === '1';

export function proxy(req: NextRequest) {
  if (!DEMO) return NextResponse.next();
  const p = req.nextUrl.pathname;
  const closed =
    p.startsWith('/mnemonic') || p.startsWith('/api/mnemonic') || p.startsWith('/api/manim') ||
    (p.startsWith('/api/extensions') && req.method !== 'GET') ||
    (p.startsWith('/api/settings') && !p.startsWith('/api/settings/test') && req.method !== 'GET');
  if (!closed) return NextResponse.next();
  if (p.startsWith('/api/')) return NextResponse.json({ code: 'demo', message: 'Not available in the online demo. Run Path of Learning on your computer for this.' }, { status: 403 });
  return NextResponse.redirect(new URL('/app', req.url));
}

export const config = {
  matcher: ['/mnemonic/:path*', '/api/mnemonic/:path*', '/api/manim/:path*', '/api/extensions/:path*', '/api/settings/:path*']
};
