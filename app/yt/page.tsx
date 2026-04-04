"use client";

import { useState } from "react";
import UrlInput from "@/components/UrlInput";
import VideoCard from "@/components/VideoCard";

interface VideoInfo {
  title: string;
  author: string;
  duration: number;
  thumbnail: string;
  viewCount: string;
  mp4Qualities: any[];
  mp3Qualities: any[];
  audioItag: number | null;
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoInfo, setVideoInfo] = useState<VideoInfo | null>(null);
  const [currentUrl, setCurrentUrl] = useState("");

  const handleFetch = async (url: string) => {
    setLoading(true);
    setError(null);
    setVideoInfo(null);
    setCurrentUrl(url);

    try {
      const res = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to fetch video info");
      }

      setVideoInfo(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      className="min-h-screen grid-bg relative"
      style={{ background: "var(--bg)" }}
    >
      {/* Ambient glow */}
      <div
        className="fixed pointer-events-none"
        style={{
          top: "-20vh",
          left: "50%",
          transform: "translateX(-50%)",
          width: "80vw",
          height: "60vh",
          background:
            "radial-gradient(ellipse at center, rgba(249,115,22,0.08) 0%, transparent 70%)",
        }}
      />

      <div className="relative z-10 container mx-auto px-4 py-16 max-w-4xl">
        {/* Header */}
        <header className="text-center mb-14">
          <div className="inline-flex items-center gap-2 mb-6">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: "var(--accent)" }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="2.5"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
            </div>
            <span
              className="text-xl font-bold tracking-wider"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--accent)",
              }}
            >
              My DVR
            </span>
          </div>

          <h1
            className="text-5xl font-extrabold mb-4 leading-tight"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--text-primary)",
            }}
          >
            Download YouTube
            <br />
            <span style={{ color: "var(--accent)" }}>
              Any format. Any quality.
            </span>
          </h1>
          <p
            className="text-lg max-w-md mx-auto"
            style={{
              color: "var(--text-secondary)",
              fontFamily: "var(--font-body)",
            }}
          >
            Paste a YouTube link to download as MP4 with quality options, or
            convert to MP3. No signup. No limits.
          </p>
        </header>

        {/* URL Input */}
        <UrlInput onFetch={handleFetch} loading={loading} />

        {/* Loading skeleton */}
        {loading && (
          <div
            className="w-full max-w-3xl mx-auto mt-8 rounded-2xl p-5 animate-[fadeIn_0.3s_ease-out]"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div className="flex gap-4">
              <div
                className="rounded-xl shrink-0"
                style={{
                  width: 160,
                  height: 90,
                  background: "var(--bg-elevated)",
                }}
              >
                <div className="w-full h-full rounded-xl shimmer opacity-20" />
              </div>
              <div className="flex-1 space-y-3 pt-1">
                <div
                  className="h-4 rounded-lg shimmer opacity-20"
                  style={{ width: "80%" }}
                />
                <div
                  className="h-4 rounded-lg shimmer opacity-10"
                  style={{ width: "50%" }}
                />
              </div>
            </div>
            <div
              className="mt-5 flex items-center gap-2"
              style={{ color: "var(--text-muted)" }}
            >
              <svg
                className="animate-spin"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeDasharray="30 70"
                />
              </svg>
              <span
                className="text-sm"
                style={{ fontFamily: "var(--font-mono)" }}
              >
                Fetching video info...
              </span>
            </div>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div
            className="w-full max-w-3xl mx-auto mt-8 rounded-2xl p-5 animate-[fadeIn_0.3s_ease-out]"
            style={{
              background: "rgba(239,68,68,0.05)",
              border: "1px solid rgba(239,68,68,0.2)",
            }}
          >
            <div className="flex items-start gap-3">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#ef4444"
                strokeWidth="2"
                className="shrink-0 mt-0.5"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
              <div>
                <p
                  className="font-semibold text-sm mb-1"
                  style={{
                    color: "#ef4444",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  Something went wrong
                </p>
                <p
                  className="text-sm"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {error}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Video card */}
        {videoInfo && !loading && (
          <div className="mt-8">
            <VideoCard info={videoInfo} url={currentUrl} />
          </div>
        )}

        {/* Features */}
        {!videoInfo && !loading && !error && (
          <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {[
              {
                icon: (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <rect x="2" y="3" width="20" height="14" rx="2" />
                    <path d="M8 21h8M12 17v4" />
                    <path d="M10 9l5 3-5 3V9z" />
                  </svg>
                ),
                title: "MP4 Video",
                desc: "144p up to 4K. Choose your quality.",
              },
              {
                icon: (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                ),
                title: "MP3 Audio",
                desc: "128 to 320 kbps. Pure audio extraction.",
              },
              {
                icon: (
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                ),
                title: "Live Streaming",
                desc: "Download streams directly to your browser.",
              },
            ].map((f, i) => (
              <div
                key={i}
                className="p-5 rounded-2xl"
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border)",
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                  style={{
                    background: "var(--accent-dim)",
                    color: "var(--accent)",
                  }}
                >
                  {f.icon}
                </div>
                <h3
                  className="font-semibold text-sm mb-1"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--text-primary)",
                  }}
                >
                  {f.title}
                </h3>
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: "var(--text-muted)" }}
                >
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <footer className="mt-20 text-center">
          <p
            className="text-xs"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            Built with Next.js · yt-dlp · ffmpeg · For personal use only
          </p>
        </footer>
      </div>
    </main>
  );
}
