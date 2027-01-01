import type { NextConfig } from "next";
import { securityHeaders } from "@lemmory/core/headers";

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: securityHeaders() }],
  /* config options here */
  cacheComponents: true,
  poweredByHeader: false,
  // The pricing page used to be "For academies", then "For users".
  redirects: async () => [
    { source: "/academies", destination: "/pricing", permanent: true },
    { source: "/users", destination: "/pricing", permanent: true },
    // The demo lives under /demo. It used to sit at /student and /teacher.
    { source: "/student/:path*", destination: "/demo/student/:path*", permanent: false },
    { source: "/teacher/:path*", destination: "/demo/teacher/:path*", permanent: false },
  ],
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
