import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Sign-in is the entry point; it sends signed-in learners on to /journey and offers guests a way in.
  redirects() {
    return [
      { source: "/", destination: "/sign-in", permanent: false },
      ...["/privacypolicy", "/privacy-policy"].map((source) => ({ source, destination: "/privacy", permanent: true })),
      ...["/termsofservice", "/terms-of-service", "/tos"].map((source) => ({ source, destination: "/terms", permanent: true })),
    ];
  },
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
