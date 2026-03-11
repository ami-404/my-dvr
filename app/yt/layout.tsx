import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "myDVR — YouTube Downloader",
  description: "Download YouTube videos as MP4 or MP3 with quality options",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
