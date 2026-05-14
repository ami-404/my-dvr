import { NextRequest } from 'next/server'
import { spawn } from 'child_process'
import ffmpeg from 'fluent-ffmpeg'
import ffmpegPath from '@ffmpeg-installer/ffmpeg'
import { PassThrough } from 'stream'

ffmpeg.setFfmpegPath(ffmpegPath.path)

export const dynamic = 'force-dynamic'
export const maxDuration = 300

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9\s\-_.]/g, '').replace(/\s+/g, '_').substring(0, 100)
}

function isValidYouTubeURL(url: string): boolean {
  try {
    const parsed = new URL(url)
    return (
      parsed.hostname === 'www.youtube.com' ||
      parsed.hostname === 'youtube.com' ||
      parsed.hostname === 'youtu.be' ||
      parsed.hostname === 'm.youtube.com'
    )
  } catch {
    return false
  }
}

function getVideoTitle(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn('yt-dlp', ['--print', 'title', '--no-playlist', '--remote-components', 'ejs:npm', '--js-runtimes', 'deno,quickjs',url])
    let title = ''
    proc.stdout.on('data', (chunk) => (title += chunk.toString()))
    proc.stderr.on('data', (err) => console.error('yt-dlp title error:', err.toString()))
    proc.on('close', (code) => {
      if (code === 0) resolve(title.trim())
      else reject(new Error('Failed to fetch video title'))
    })
  })
}

function spawnYtDlp(args: string[]): PassThrough {
  const passThrough = new PassThrough()
  const proc = spawn('yt-dlp', args)

  proc.stdout.pipe(passThrough)
  proc.stderr.on('data', (data) => console.error('yt-dlp stderr:', data.toString()))
  proc.on('error', (err) => passThrough.destroy(err))
  proc.on('close', (code) => {
    if (code !== 0 && !passThrough.destroyed) {
      passThrough.destroy(new Error(`yt-dlp exited with code ${code}`))
    }
  })

  return passThrough
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const url = searchParams.get('url')
  const format = searchParams.get('format') || 'mp4'
  const formatId = searchParams.get('itag')
  const bitrate = searchParams.get('bitrate') ? parseInt(searchParams.get('bitrate')!) : 192
  const customTitle = searchParams.get('title') || ''
  const customArtist = searchParams.get('artist') || ''

  if (!url) {
    return new Response('URL is required', { status: 400 })
  }

  try {
    if (!isValidYouTubeURL(url)) {
      return new Response('Invalid YouTube URL', { status: 400 })
    }

    const rawTitle = await getVideoTitle(url)
    const title = sanitizeFilename(customTitle || rawTitle)
    const artist = customArtist || ''

    if (format === 'mp3') {
      const ytDlpStream = spawnYtDlp([
        '--format', 'bestaudio',
        '--no-playlist',
        '-o', '-',
        url,
      ])

      // ffmpeg's .pipe() RETURNS the output stream — capture it
      const ffmpegOutput = ffmpeg(ytDlpStream)
        .audioCodec('libmp3lame')
        .audioBitrate(bitrate)
        .format('mp3')
        .outputOption( '-metadata', `artist=${artist}`)
        .outputOption( '-metadata', `title=${title}` )
        // .outputOptions([
        //   '-metadata', `title=${title}`,
        //   '-metadata', `artist=${artist}`,
        //   // id3v2_version 3 is broadly compatible (iTunes, Windows, etc.)
        //   '-id3v2_version', '3',
        // ])
        .on('error', (err) => {
          console.error('FFmpeg error:', err)
        })
        .pipe() as PassThrough  // no argument = returns a PassThrough stream

      const webStream = new ReadableStream({
        start(controller) {
          ffmpegOutput.on('data', (chunk: Buffer) => controller.enqueue(chunk))
          ffmpegOutput.on('end', () => controller.close())
          ffmpegOutput.on('error', (err: Error) => controller.error(err))
        },
        cancel() {
          ffmpegOutput.destroy()
          ytDlpStream.destroy()
        },
      })

      return new Response(webStream, {
        headers: {
          'Content-Type': 'audio/mpeg',
          'Content-Disposition': `attachment; filename="${title}.mp3"`,
          'Transfer-Encoding': 'chunked',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-cache',
        },
      })

    } else {
      const ytDlpArgs = ['--no-playlist', '-o', '-']

      if (formatId) {
        ytDlpArgs.push('--format', formatId)
      } else {
        ytDlpArgs.push('--format', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]')
        ytDlpArgs.push('--merge-output-format', 'mp4')
      }

      ytDlpArgs.push(url)

      const ytDlpStream = spawnYtDlp(ytDlpArgs)

      const webStream = new ReadableStream({
        start(controller) {
          ytDlpStream.on('data', (chunk: Buffer) => controller.enqueue(chunk))
          ytDlpStream.on('end', () => controller.close())
          ytDlpStream.on('error', (err: Error) => controller.error(err))
        },
        cancel() {
          ytDlpStream.destroy()
        },
      })

      return new Response(webStream, {
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Disposition': `attachment; filename="${title}.mp4"`,
          'Transfer-Encoding': 'chunked',
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-cache',
        },
      })
    }
  } catch (err: unknown) {
    if (err instanceof Error) {
      console.error('Download error:', err)
      return new Response(err?.message || 'Download failed', { status: 500 })
    } else {
      console.error("An unexpected error occurred", err);
    }
  }
}
