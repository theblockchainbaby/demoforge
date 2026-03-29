export interface Caption {
  text: string;
  startSec: number;
  endSec: number;
}

/**
 * Generate timed captions from narration segments.
 * Each segment gets evenly distributed timing within its scene duration.
 */
export function generateCaptions(
  segments: { text: string; sceneDurationSec: number; sceneStartSec: number }[]
): Caption[] {
  const captions: Caption[] = [];

  for (const seg of segments) {
    // Split into sentences
    const sentences = seg.text
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 0);

    if (sentences.length === 0) continue;

    const timePerSentence = seg.sceneDurationSec / sentences.length;

    sentences.forEach((sentence, i) => {
      captions.push({
        text: sentence.trim(),
        startSec: seg.sceneStartSec + i * timePerSentence,
        endSec: seg.sceneStartSec + (i + 1) * timePerSentence,
      });
    });
  }

  return captions;
}

/**
 * Export captions as SRT subtitle format.
 */
export function captionsToSrt(captions: Caption[]): string {
  return captions
    .map((cap, i) => {
      const start = formatSrtTime(cap.startSec);
      const end = formatSrtTime(cap.endSec);
      return `${i + 1}\n${start} --> ${end}\n${cap.text}\n`;
    })
    .join("\n");
}

function formatSrtTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad3(ms)}`;
}

/**
 * Export captions as WebVTT subtitle format.
 */
export function captionsToVtt(captions: Caption[]): string {
  const lines = ["WEBVTT", ""];
  captions.forEach((cap, i) => {
    const start = formatVttTime(cap.startSec);
    const end = formatVttTime(cap.endSec);
    lines.push(`${i + 1}`);
    lines.push(`${start} --> ${end}`);
    lines.push(cap.text);
    lines.push("");
  });
  return lines.join("\n");
}

function formatVttTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.floor((sec % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad3(ms)}`;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function pad3(n: number): string {
  return n.toString().padStart(3, "0");
}
