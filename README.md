# My DVR

My DVR is a self-hosted YouTube downloader with a clean web interface for previewing videos and downloading them as MP4 or MP3. It uses **yt-dlp** to retrieve video information and media streams, and **FFmpeg** to convert audio to MP3.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)

## Features

- Paste a YouTube link, including `youtube.com`, `youtu.be`, mobile YouTube, and Shorts URLs
- Preview the title, channel, duration, views, thumbnail, and available qualities
- Download MP4 video with selectable resolution
- Download MP3 audio at 128, 192, or 320 kbps
- Customize the output filename for MP4 and MP3 downloads
- Set MP3 artist metadata
- Stream downloads directly to the browser
- Responsive dark interface with download progress and error states

## Tech Stack

- [Next.js 16](https://nextjs.org/) and [React 19](https://react.dev/) for the web application
- [TypeScript](https://www.typescriptlang.org/) for application code
- [Tailwind CSS 4](https://tailwindcss.com/) for styling
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) for YouTube metadata and media retrieval
- [FFmpeg](https://ffmpeg.org/) and [fluent-ffmpeg](https://github.com/fluent-ffmpeg/node-fluent-ffmpeg) for MP3 conversion
- Docker for a self-contained deployment

## Prerequisites

### Docker

Docker is the recommended setup. The Docker image installs the Node.js runtime, Python, FFmpeg, and yt-dlp automatically.

### Local development

For local development, install:

- Node.js 20 or newer
- npm
- [FFmpeg](https://ffmpeg.org/download.html)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp)

Make sure `ffmpeg` and `yt-dlp` are available in your `PATH`.

## Getting Started

### Run with Docker

```bash
docker build -t my-dvr .
docker run --rm -p 3000:3000 my-dvr
```

Open [http://localhost:3000](http://localhost:3000).

### Run locally

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Run the production server |
| `npm run lint` | Run ESLint |

## How It Works

1. Enter a YouTube URL in the input field.
2. The application validates the URL and calls `/api/info`.
3. The server runs `yt-dlp --dump-json` and returns video details and available formats.
4. Choose an MP4 resolution or MP3 bitrate.
5. The application calls `/api/download` and streams the generated file into the browser.

### API Routes

| Route | Purpose |
| --- | --- |
| `GET /api/info?url=<youtube-url>` | Retrieve video metadata and available formats |
| `GET /api/download?url=<youtube-url>&format=mp4&itag=<format-id>` | Download an MP4 at the selected format |
| `GET /api/download?url=<youtube-url>&format=mp3&bitrate=<128|192|320>` | Convert the audio to MP3 |

Additional download parameters include `title` for a custom filename and `artist` for MP3 artist metadata.

## Project Structure

```text
app/
├── api/
│   ├── info/route.ts       # Video metadata endpoint
│   └── download/route.ts   # MP4 and MP3 download endpoint
├── page.tsx                # Main downloader interface
├── layout.tsx              # Application layout
└── globals.css             # Global styles
components/
├── UrlInput.tsx            # YouTube URL input and fetch controls
└── VideoCard.tsx           # Metadata, quality selection, and downloads
Dockerfile                  # Production container configuration
next.config.ts              # Next.js standalone output and image hosts
```

## Production Deployment

The included Dockerfile creates a standalone Next.js image and exposes port `3000`. Build and run it with:

```bash
docker build -t my-dvr .
docker run -d --name my-dvr -p 3000:3000 my-dvr
```

The application is designed for a private or personal deployment. Configure reverse proxies and TLS according to your hosting environment if the service is exposed to the internet.

## Notes

- Download availability and quality depend on YouTube and the format data returned by yt-dlp.
- The server processes downloads in memory and streams them to the browser.
- Keep yt-dlp and FFmpeg updated for compatibility with YouTube and current media formats.
- Use this project only for content you are authorized to download and in accordance with applicable laws and YouTube terms.
