import type { NextConfig } from "next";

const nextConfig: NextConfig = {

  output: 'standalone',

    images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
      },
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
      },
    ],
  },

 serverExternalPackages: ['fluent-ffmpeg', 'yt-dlp', '@ffmpeg-installer/ffmpeg'],
};

export default nextConfig;
