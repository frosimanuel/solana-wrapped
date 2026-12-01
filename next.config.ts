import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The share card reads fonts and the attribution logo with fs at request time; the path is built
  // from variables, so tracing cannot see it. Ship both folders with the card routes.
  outputFileTracingIncludes: {
    "/s/[shareId]/opengraph-image": ["./public/fonts/**/*", "./public/brand/**/*"],
    "/s/[shareId]/twitter-image": ["./public/fonts/**/*", "./public/brand/**/*"],
  },
  /* config options here */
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
