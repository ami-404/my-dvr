"use client";

import Image from "next/image";
import { useState } from "react";

interface Quality {
  label: string;
  itag?: number;
  formatId?: string;
  qualityLabel?: string;
  fps?: number | null;
  filesize?: number | null;
  bitrate?: number;
}

interface VideoInfo {
  title: string;
  author: string;
  duration: number;
  thumbnail: string;
  viewCount: string;
  mp4Qualities: Quality[];
  mp3Qualities: Quality[];
  audioItag?: number | null;
  audioFormatId?: string | null;
}

interface DownloadState {
  active: boolean;
  bytes: number;
  startTime: number;
  done: boolean;
  error: string | null;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0)
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatViews(views: string): string {
  const n = parseInt(views);
  if (isNaN(n)) return views;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B views`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return `${n} views`;
}

function sanitizeForFilename(s: string): string {
  return s.replace(/[^a-zA-Z0-9\s\-_.]/g, "").trim() || "download";
}

// Reusable styled input
function MetaInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className="flex-1 md:flex-2 min-w-0">
      <label
        className="block text-xs mb-1.5 font-medium"
        style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}
      >
        {label}
      </label>
      <div
        className="rounded-xl px-3 py-2.5 transition-all duration-200"
        style={{
          background: "var(--bg-elevated)",
          border: `1px solid ${focused ? "var(--accent)" : "var(--border)"}`,
          boxShadow: focused ? "0 0 0 3px var(--accent-dim)" : "none",
        }}
      >
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm outline-none"
          style={{
            color: "var(--text-primary)",
            fontFamily: "var(--font-body)",
          }}
        />
      </div>
    </div>
  );
}

export default function VideoCard({
  info,
  url,
}: {
  info: VideoInfo;
  url: string;
}) {
  const [tab, setTab] = useState<"mp4" | "mp3">("mp4");
  const [selectedMp4, setSelectedMp4] = useState<Quality>(info.mp4Qualities[0]);
  const [selectedMp3, setSelectedMp3] = useState<Quality>(info.mp3Qualities[0]);

  // Editable metadata — pre-filled from video info
  const [customTitle, setCustomTitle] = useState(info.title);
  const [customArtist, setCustomArtist] = useState(info.author);

  const [downloadState, setDownloadState] = useState<DownloadState>({
    active: false,
    bytes: 0,
    startTime: 0,
    done: false,
    error: null,
  });

  const handleDownload = async () => {
    const isMP3 = tab === "mp3";
    const params = new URLSearchParams({ url, format: isMP3 ? "mp3" : "mp4" });

    if (isMP3) {
      params.set("bitrate", String(selectedMp3.bitrate || 192));
      // Pass metadata for ID3 tags
      params.set("title", customTitle);
      params.set("artist", customArtist);
    } else {
      const formatId = selectedMp4.formatId || selectedMp4.itag?.toString();
      if (formatId) params.set("itag", formatId);
      // Pass title for filename
      params.set("title", customTitle);
    }

    setDownloadState({
      active: true,
      bytes: 0,
      startTime: Date.now(),
      done: false,
      error: null,
    });

    try {
      const response = await fetch(`/api/download?${params.toString()}`);

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Download failed");
      }

      const reader = response.body!.getReader();
      const chunks: BlobPart[] = []; // Uint8Array[]
      let totalBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        totalBytes += value.length;
        setDownloadState((prev) => ({ ...prev, bytes: totalBytes }));
      }

      // Trigger browser save dialog
      const blob = new Blob(chunks, {
        type: isMP3 ? "audio/mpeg" : "video/mp4",
      });
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      // Use the user's custom title for the saved filename
      a.download = `${sanitizeForFilename(customTitle)}.${isMP3 ? "mp3" : "mp4"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);

      setDownloadState((prev) => ({ ...prev, active: false, done: true }));
      setTimeout(
        () => setDownloadState((prev) => ({ ...prev, done: false })),
        4000,
      );
    } catch (err: any) {
      setDownloadState((prev) => ({
        ...prev,
        active: false,
        error: err.message,
      }));
    }
  };

  const elapsedSecs = downloadState.active
    ? Math.max(1, (Date.now() - downloadState.startTime) / 1000)
    : 1;
  const speed = downloadState.bytes / elapsedSecs;

  return (
    <div
      className="w-full max-w-3xl mx-auto rounded-2xl overflow-hidden animate-[slideUp_0.4s_ease-out]"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
      }}
    >
      {/* Thumbnail + Info */}
      <div className="flex gap-4 p-5">
        <div
          className="flex-shrink-0 relative rounded-xl overflow-hidden"
          style={{ width: 160, height: 90 }}
        >
          {info.thumbnail ? (
            <Image
              src={info.thumbnail}
              alt={info.title}
              width={160}
              height={90}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{ background: "var(--bg-elevated)" }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                <rect width="24" height="24" rx="4" fill="#FF0000" />
                <path d="M9.5 15.5V8.5L16.5 12L9.5 15.5Z" fill="white" />
              </svg>
            </div>
          )}
          <div
            className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-xs font-semibold"
            style={{
              background: "rgba(0,0,0,0.85)",
              color: "white",
              fontFamily: "var(--font-mono)",
            }}
          >
            {formatDuration(info.duration)}
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h2
            className="font-semibold text-base leading-tight mb-1.5 line-clamp-2"
            style={{
              fontFamily: "var(--font-display)",
              color: "var(--text-primary)",
            }}
          >
            {info.title}
          </h2>
          <div className="flex items-center gap-3">
            <span
              className="text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              {info.author}
            </span>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>
              {formatViews(info.viewCount)}
            </span>
          </div>
        </div>
      </div>

      <div style={{ height: "1px", background: "var(--border)" }} />

      {/* Format tabs */}
      <div className="px-5 pt-5">
        <div
          className="inline-flex rounded-xl p-1 gap-1"
          style={{ background: "var(--bg-elevated)" }}
        >
          {(["mp4", "mp3"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-200"
              style={{
                background: tab === t ? "var(--accent)" : "transparent",
                color: tab === t ? "white" : "var(--text-secondary)",
                fontFamily: "var(--font-display)",
                letterSpacing: "0.05em",
              }}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Quality selector + Metadata + Download */}
      <div className="px-5 pt-4 pb-5 space-y-4">
        {/* Quality pills */}
        <div>
          <p
            className="text-xs mb-3 font-medium"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {tab === "mp4" ? "SELECT VIDEO QUALITY" : "SELECT AUDIO QUALITY"}
          </p>
          <div className="flex flex-wrap gap-2">
            {tab === "mp4" &&
              info.mp4Qualities.map((q, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedMp4(q)}
                  className="px-3 py-2 rounded-xl text-sm transition-all duration-150 text-left"
                  style={{
                    background:
                      selectedMp4 === q
                        ? "var(--accent-dim)"
                        : "var(--bg-elevated)",
                    border: `1px solid ${selectedMp4 === q ? "var(--accent)" : "var(--border)"}`,
                    color:
                      selectedMp4 === q
                        ? "var(--accent)"
                        : "var(--text-secondary)",
                  }}
                >
                  <span
                    className="font-semibold"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {q.qualityLabel}
                  </span>
                  {q.fps && q.fps > 30 && (
                    <span className="ml-1 text-xs opacity-70">{q.fps}fps</span>
                  )}
                  {q.filesize && (
                    <span className="ml-2 text-xs opacity-50">
                      ~{formatBytes(q.filesize)}
                    </span>
                  )}
                </button>
              ))}

            {tab === "mp3" &&
              info.mp3Qualities.map((q, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedMp3(q)}
                  className="px-4 py-2 rounded-xl text-sm transition-all duration-150"
                  style={{
                    background:
                      selectedMp3 === q
                        ? "var(--accent-dim)"
                        : "var(--bg-elevated)",
                    border: `1px solid ${selectedMp3 === q ? "var(--accent)" : "var(--border)"}`,
                    color:
                      selectedMp3 === q
                        ? "var(--accent)"
                        : "var(--text-secondary)",
                  }}
                >
                  <span
                    className="font-semibold"
                    style={{ fontFamily: "var(--font-mono)" }}
                  >
                    {q.bitrate} kbps
                  </span>
                  <span className="ml-2 text-xs opacity-60">
                    {q.bitrate === 320
                      ? "Best"
                      : q.bitrate === 192
                        ? "High"
                        : "Standard"}
                  </span>
                </button>
              ))}
          </div>
        </div>

        {/* ── Editable metadata fields ── */}
        <div>
          <p
            className="text-xs mb-3 font-medium"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-mono)",
            }}
          >
            {tab === "mp4"
              ? "FILE NAME"
              : "TRACK METADATA (written into MP3 tags)"}
          </p>

          {tab === "mp4" && (
            <MetaInput
              label="Title / filename"
              value={customTitle}
              onChange={setCustomTitle}
              placeholder="Enter video title..."
            />
          )}

          {/* <div className="grid gap-2 grid-cols-2 lg:grid-cols-auto"> */}
          {/* grid gap-2 grid-cols-2 lg:grid-cols-auto */}
          {tab === "mp3" && (
            <div className="flex flex-col gap-3 md:flex-row">
              <MetaInput
                label="Track title"
                value={customTitle}
                onChange={setCustomTitle}
                placeholder="Enter song title..."
              />
              <MetaInput
                label="Artist"
                value={customArtist}
                onChange={setCustomArtist}
                placeholder="Enter artist name..."
              />
            </div>
          )}
        </div>

        {/* Download button */}
        <button
          onClick={handleDownload}
          disabled={downloadState.active}
          className="w-full py-3.5 rounded-xl font-semibold text-base transition-all duration-200 flex items-center justify-center gap-2.5 active:scale-[0.99] disabled:cursor-not-allowed"
          style={{
            background: downloadState.active
              ? "var(--bg-elevated)"
              : downloadState.done
                ? "#22c55e"
                : "var(--accent)",
            color: downloadState.active ? "var(--text-secondary)" : "white",
            fontFamily: "var(--font-display)",
            letterSpacing: "0.04em",
          }}
        >
          {downloadState.done ? (
            <>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M20 6L9 17l-5-5" />
              </svg>
              Downloaded!
            </>
          ) : downloadState.active ? (
            <>
              <svg
                className="animate-spin"
                width="18"
                height="18"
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
              Downloading...
            </>
          ) : (
            <>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Download {tab.toUpperCase()}
              {tab === "mp4"
                ? ` — ${selectedMp4?.qualityLabel || ""}`
                : ` — ${selectedMp3?.bitrate || 192}kbps`}
            </>
          )}
        </button>

        {/* Progress */}
        {downloadState.active && (
          <div className="animate-[fadeIn_0.3s_ease-out]">
            <div className="flex justify-between items-center mb-2">
              <span
                className="text-xs"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Streaming...
              </span>
              <span
                className="text-xs font-medium"
                style={{
                  color: "var(--accent)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {formatBytes(downloadState.bytes)} / ?
              </span>
            </div>
            <div
              className="w-full h-1.5 rounded-full overflow-hidden"
              style={{ background: "var(--bg-elevated)" }}
            >
              <div
                className="h-full rounded-full shimmer"
                style={{ width: "60%" }}
              />
            </div>
            <div className="mt-1.5 flex justify-between">
              <span
                className="text-xs"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                {formatBytes(speed)}/s
              </span>
              <span
                className="text-xs"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Processing in memory...
              </span>
            </div>
          </div>
        )}

        {/* Error */}
        {downloadState.error && (
          <div
            className="p-3 rounded-xl text-sm animate-[fadeIn_0.3s_ease-out]"
            style={{
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.3)",
              color: "#f87171",
            }}
          >
            <span className="font-semibold">Error: </span>
            {downloadState.error}
          </div>
        )}
      </div>
    </div>
  );
}
