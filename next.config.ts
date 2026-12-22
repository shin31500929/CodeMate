import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Googleアカウントのプロフィール画像
    remotePatterns: [new URL("https://lh3.googleusercontent.com/**")],
  },
};

export default nextConfig;
