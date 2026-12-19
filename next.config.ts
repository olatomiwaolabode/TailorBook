import type { NextConfig } from "next";

const allowedActionOrigins = new Set<string>();
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

if (siteUrl) {
  try {
    allowedActionOrigins.add(new URL(siteUrl).host);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL must be a valid absolute URL.");
  }
}

for (const origin of process.env.SERVER_ACTION_ALLOWED_ORIGINS?.split(",") ?? []) {
  const host = origin.trim();
  if (host) allowedActionOrigins.add(host);
}

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
      allowedOrigins: [...allowedActionOrigins],
    },
  },
};

export default nextConfig;
