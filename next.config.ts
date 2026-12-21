import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // sandboxed widgets (origin "null") import manim-web from here as ES modules: they need CORS
  async headers() {
    return [{ source: '/vendor/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }, { key: 'Cache-Control', value: 'public, max-age=604800' }] }];
  }
};

export default nextConfig;
