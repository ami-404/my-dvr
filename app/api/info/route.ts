import { log } from "console";
import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
// import path from "path";
// import cokies from @/server/cookies.txt

const execAsync = promisify(exec);

function isValidYouTubeURL(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === "www.youtube.com" ||
      parsed.hostname === "youtube.com" ||
      parsed.hostname === "youtu.be" ||
      parsed.hostname === "m.youtube.com"
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");
  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  try {
    if (!isValidYouTubeURL(url)) {
      return NextResponse.json(
        { error: "Invalid YouTube URL" },
        { status: 400 },
      );
    }

    // const cookie = path.join(process.cwd(), 'cookies.txt');

    //  --cookies @/server/cookies.txt
    // Fetch full JSON info from yt-dlp
    const { stdout } = await execAsync(
      `yt-dlp --dump-json --no-playlist "${url}"`,
    );
    // --cookies cookie 
    const info = JSON.parse(stdout);
    log(info);

    const formats: any[] = info.formats || [];

    // --- MP4 Qualities ---
    const mp4Qualities: {
      label: string;
      formatId: string;
      qualityLabel: string;
      fps: number | null;
      filesize: number | null;
    }[] = [];

    // Combined video+audio formats (has both vcodec and acodec, not 'none')
    const videoAndAudioFormats = formats.filter(
      (f) =>
        f.ext === "mp4" &&
        f.vcodec !== "none" &&
        f.acodec !== "none" &&
        f.height,
    );

    videoAndAudioFormats.forEach((format) => {
      const qualityLabel = `${format.height}p`;
      mp4Qualities.push({
        label: `${qualityLabel} (${format.fps || 30}fps) — Audio included`,
        formatId: format.format_id,
        qualityLabel,
        fps: format.fps || null,
        filesize: format.filesize || format.filesize_approx || null,
      });
    });

    // Video-only high quality formats
    const highQualityHeights = [2160, 1440, 1080, 720];
    const videoOnlyFormats = formats.filter(
      (f) =>
        f.ext === "mp4" &&
        f.vcodec !== "none" &&
        (f.acodec === "none" || !f.acodec) &&
        f.height &&
        highQualityHeights.includes(f.height),
    );

    videoOnlyFormats.forEach((format) => {
      const qualityLabel = `${format.height}p`;
      // const existing = mp4Qualities.find((q) => q.qualityLabel === qualityLabel);
      const existing = mp4Qualities.find(
        (q) => q.qualityLabel === qualityLabel && !q.label.includes("No audio"),
      );
      if (!existing) {
        mp4Qualities.push({
          label: `${qualityLabel} (${format.fps || 30}fps) — No audio`,
          formatId: format.format_id,
          qualityLabel,
          fps: format.fps || null,
          filesize: format.filesize || format.filesize_approx || null,
        });
      }
    });

    // Sort by quality descending
    const qualityOrder = [2160, 1440, 1080, 720, 480, 360, 240, 144];
    mp4Qualities.sort((a, b) => {
      const aHeight = parseInt(a.qualityLabel);
      const bHeight = parseInt(b.qualityLabel);
      return (
        (qualityOrder.indexOf(aHeight) === -1
          ? 99
          : qualityOrder.indexOf(aHeight)) -
        (qualityOrder.indexOf(bHeight) === -1
          ? 99
          : qualityOrder.indexOf(bHeight))
      );
    });

    // --- MP3 Qualities ---
    const mp3Qualities = [
      { label: "320 kbps — Best quality", bitrate: 320 },
      { label: "192 kbps — High quality", bitrate: 192 },
      { label: "128 kbps — Standard", bitrate: 128 },
    ];

    // Best audio format
    const audioOnlyFormats = formats.filter(
      (f) => f.acodec !== "none" && (f.vcodec === "none" || !f.vcodec),
    );
    const bestAudio = audioOnlyFormats.sort(
      (a, b) => (b.abr || 0) - (a.abr || 0),
    )[0];

    // Thumbnail: pick the largest
    const thumbnails: any[] = info.thumbnails || [];
    const thumbnail =
      thumbnails.length > 0 ? thumbnails[thumbnails.length - 1].url : "";

    return NextResponse.json({
      title: info.title,
      author: info.uploader || info.channel || "Unknown",
      duration: info.duration || 0,
      thumbnail,
      viewCount: info.view_count?.toString() || "0",
      mp4Qualities: mp4Qualities.slice(0, 8),
      mp3Qualities,
      audioFormatId: bestAudio?.format_id || null,
    });
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error("Info error:", err);
      return NextResponse.json(
        { error: err?.message || "Failed to fetch video info" },
        { status: 500 },
      );
    } else {
      console.error("An unexpected error occurred", err);
    }
  }
}
