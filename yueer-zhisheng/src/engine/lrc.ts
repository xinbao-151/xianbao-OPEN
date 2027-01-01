export interface LyricLine {
  time: number;
  text: string;
  translation?: string;
}

const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

function parseTimestamp(minutes: string, seconds: string, fraction?: string): number {
  const min = Number(minutes);
  const sec = Number(seconds);
  let ms = 0;
  if (fraction) {
    ms = Number(fraction.padEnd(3, '0').slice(0, 3));
  }
  return min * 60 + sec + ms / 1000;
}

function parseRaw(lyric: string): { lines: LyricLine[]; offset: number } {
  const lines: LyricLine[] = [];
  let offset = 0;
  for (const rawLine of lyric.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;

    const offsetMatch = line.match(/^\[offset:\s*(-?\d+)\]/i);
    if (offsetMatch) {
      offset = Number(offsetMatch[1]) / 1000;
      continue;
    }

    const timestamps: number[] = [];
    TIME_TAG.lastIndex = 0;
    let match = TIME_TAG.exec(line);
    while (match) {
      timestamps.push(parseTimestamp(match[1], match[2], match[3]));
      match = TIME_TAG.exec(line);
    }
    if (!timestamps.length) continue;

    const text = line.replace(TIME_TAG, '').trim();
    for (const time of timestamps) {
      lines.push({ time, text });
    }
  }
  lines.sort((a, b) => a.time - b.time);
  return { lines, offset };
}

/**
 * LRC parser with optional translated lyrics. Translations are matched by
 * timestamp (within 120ms) because providers ship them as a second document.
 */
export function parseLyrics(lyric: string, translation = ''): LyricLine[] {
  if (!lyric.trim()) return [];
  const { lines, offset } = parseRaw(lyric);
  if (offset) {
    for (const line of lines) line.time += offset;
  }

  if (translation.trim()) {
    const { lines: translated } = parseRaw(translation);
    for (const line of lines) {
      const hit = translated.find((candidate) => Math.abs(candidate.time - line.time) < 0.12);
      if (hit && hit.text && hit.text !== line.text) line.translation = hit.text;
    }
  }

  // Collapse duplicate timestamps (common in bilingual LRC files).
  const merged: LyricLine[] = [];
  for (const line of lines) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.time - line.time) < 0.02) {
      if (!last.text && line.text) last.text = line.text;
      if (line.translation && !last.translation) last.translation = line.translation;
      continue;
    }
    merged.push({ ...line });
  }
  return merged;
}

export function activeLineIndex(lines: LyricLine[], currentTime: number): number {
  if (!lines.length) return -1;
  let low = 0;
  let high = lines.length - 1;
  let result = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].time <= currentTime + 0.08) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return result;
}
