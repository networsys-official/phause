import type { NextConfig } from "next";
 
const nextConfig: NextConfig = {
  output: "standalone",
 
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
  },
 
  // Proxy certificate branding images from the phishingsimulation app
  // so the browser sees them as same-origin (no CORS needed).
  async rewrites() {
    return [
      {
        source: "/branding-proxy/:path*",
        destination:
          "https://phishingsimulation.webandappdevelopmenttech.com/api/uploads/certificate-branding/:path*",
      },
    ];
  },
 
  /* Ignore TypeScript errors during production builds */
  typescript: {
    ignoreBuildErrors: true,
  },
 
  images: {
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "3000", pathname: "/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "3000", pathname: "/**" },
      { protocol: "https", hostname: "phause.vercel.app", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
    ],
  },
 
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};
 
export default nextConfig;