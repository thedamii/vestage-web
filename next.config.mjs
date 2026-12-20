/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["127.0.0.1", "192.168.0.192"],
  async headers() {
    return [{source:"/:path*",has:[{type:"host",value:"preview\\.vestagelimited\\.com"}],headers:[{key:"X-Robots-Tag",value:"noindex, nofollow"}]}];
  },
  cacheComponents: true,
  partialPrefetching: true,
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