"use client";

import { useState, useRef } from "react";

interface UrlInputProps {
  onFetch: (url: string) => void;
  loading: boolean;
}

export default function UrlInput({ onFetch, loading }: UrlInputProps) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (trimmed) onFetch(trimmed);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setValue(text);
      setTimeout(() => onFetch(text.trim()), 100);
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div className=" w-full max-w-3xl mx-auto">
      <div
        className={`relative rounded-2xl transition-all duration-300 ${
          focused
            ? "shadow-[0_0_0_2px_rgba(249,115,22,0.5),0_0_40px_rgba(249,115,22,0.15)]"
            : "shadow-[0_0_0_1px_rgba(255,255,255,0.07)]"
        }`}
        style={{ background: "var(--bg-card)" }}
      >
        {/* YouTube icon */}
        <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M23.5 6.5C23.5 6.5 23.2 4.5 22.3 3.6C21.2 2.4 20 2.4 19.4 2.3C16.2 2.1 11.5 2.1 11.5 2.1C11.5 2.1 6.8 2.1 3.6 2.3C3 2.4 1.8 2.4 0.7 3.6C-0.2 4.5 -0.5 6.5 -0.5 6.5C-0.5 6.5 -0.8 8.8 -0.8 11.1V13.3C-0.8 15.6 -0.5 17.9 -0.5 17.9C-0.5 17.9 -0.2 19.9 0.7 20.8C1.8 22 3.2 21.9 3.9 22.1C6.1 22.3 11.5 22.3 11.5 22.3C11.5 22.3 16.2 22.3 19.4 22.1C20 22 21.2 22 22.3 20.8C23.2 19.9 23.5 17.9 23.5 17.9C23.5 17.9 23.8 15.6 23.8 13.3V11.1C23.8 8.8 23.5 6.5 23.5 6.5Z"
              fill="#FF0000"
            />
            <path d="M9.5 15.5V8.5L16.5 12L9.5 15.5Z" fill="white" />
          </svg>
        </div>

        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder="Paste a YouTube link..."
          className="w-full bg-transparent text-base py-5 pl-14 pr-40 rounded-2xl outline-none placeholder:text-gray-600"
          style={{
            fontFamily: "var(--font-body)",
            color: "var(--text-primary)",
          }}
          disabled={loading}
        />

        {/* Buttons */}
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-2">
          <button
            onClick={handlePaste}
            disabled={loading}
            className="px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 disabled:opacity-40"
            style={{
              background: "var(--bg-elevated)",
              color: "var(--text-secondary)",
              fontFamily: "var(--font-body)",
            }}
            title="Paste from clipboard"
          >
            Paste
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !value.trim()}
            className="px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
            style={{
              background:
                loading || !value.trim()
                  ? "var(--bg-elevated)"
                  : "var(--accent)",
              color: loading || !value.trim() ? "var(--text-muted)" : "white",
              fontFamily: "var(--font-body)",
            }}
          >
            {loading ? (
              <span className="flex items-center gap-2">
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
                Fetching
              </span>
            ) : (
              "Fetch"
            )}
          </button>
        </div>
      </div>

      <p
        className="text-center mt-3 text-xs"
        style={{ color: "var(--text-muted)", fontFamily: "var(--font-mono)" }}
      >
        Supports youtube.com/watch?v=... · youtu.be/... · Shorts
      </p>
    </div>
  );
}
