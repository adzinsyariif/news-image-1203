// news-image-20261203 entry (Node 22, standard library only).
// The entry image is entry.png beside this file; the program copies it to
// /output/entry.png (MAKEFUN_OUTPUT_DIR stands in for /output outside the
// grader). The source is resolved relative to this script file, never cwd,
// so the program works from any working directory. The gate accepts a whole
// PNG or JPEG of at most 1 MiB and 1024x1024 pixels; the checks below print
// a warning on stderr when entry.png is past a limit, but the copy happens
// either way and the exit code stays 0.

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const src = new URL('./entry.png', import.meta.url);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
copyFileSync(src, join(outDir, 'entry.png'));

const MAX_BYTES = 1048576;
const MAX_DIM = 1024;
const bytes = statSync(src).size;
const head = readFileSync(src).subarray(0, 65536);
const size = pictureSize(head);
if (bytes > MAX_BYTES) console.error(`picture cap: entry.png is ${bytes} bytes (max ${MAX_BYTES})`);
if (size === null) console.error('picture: entry.png is neither a PNG nor a JPEG whose size can be read');
else if (size.width > MAX_DIM || size.height > MAX_DIM) console.error(`picture cap: entry.png is ${size.width}x${size.height} pixels (max ${MAX_DIM}x${MAX_DIM})`);

/** Width/height from a PNG IHDR or a JPEG frame header, or null. */
function pictureSize(b: Buffer): { width: number; height: number } | null {
  const u16 = (at: number): number => (b[at]! << 8) | b[at + 1]!;
  const u32 = (at: number): number => ((b[at]! << 24) | (b[at + 1]! << 16) | (b[at + 2]! << 8) | b[at + 3]!) >>> 0;
  const pngMagic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length >= 24 && pngMagic.every((v, i) => b[i] === v) && b.toString('ascii', 12, 16) === 'IHDR') {
    return { width: u32(16), height: u32(20) };
  }
  if (b.length < 3 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let at = 2;
  while (at + 9 <= b.length && b[at] === 0xff) {
    const m = b[at + 1]!;
    if (m === 0xff) at += 1;
    else if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) at += 2;
    else if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { width: u16(at + 7), height: u16(at + 5) };
    else if (m === 0xd9 || m === 0xda) return null;
    else at += 2 + u16(at + 2);
  }
  return null;
}
