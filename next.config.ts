import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 這個網站全部在瀏覽器端運作，不需要快取元件（它會把離開的頁面藏起來保留舊狀態）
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
