/**
 * Works out how long a video is from the file itself, so the price doesn't
 * depend on what the browser says. Reads small pieces, not the whole file.
 * Returns null for formats it can't read (such as AVI).
 */
export async function videoSeconds(url: string): Promise<number | null> {
  try {
    const head = await readBytes(url, "bytes=0-15");
    if (head.length < 12) return null;
    if (uint32(head, 0) === 0x1a45dfa3) return await webmSeconds(url);
    return await mp4Seconds(url);
  } catch (error) {
    console.error("Could not measure the video:", error);
    return null;
  }
}

async function readBytes(url: string, range: string): Promise<Uint8Array> {
  const response = await fetch(url, { headers: { Range: range } });
  // Without a 206 the server is sending the whole file. Don't download it.
  if (response.status !== 206) {
    await response.body?.cancel();
    throw new Error(`Expected part of the file, got status ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const uint32 = (b: Uint8Array, at: number) => view(b).getUint32(at);
const uint64 = (b: Uint8Array, at: number) => Number(view(b).getBigUint64(at));

/** MP4 and MOV files are a list of boxes. The length is in moov > mvhd. */
async function mp4Seconds(url: string): Promise<number | null> {
  let at = 0;
  for (let i = 0; i < 50; i++) {
    const header = await readBytes(url, `bytes=${at}-${at + 15}`);
    if (header.length < 16) return null;
    const type = String.fromCharCode(...header.subarray(4, 8));
    const size = uint32(header, 0) === 1 ? uint64(header, 8) : uint32(header, 0);

    if (type === "moov") {
      const box = await readBytes(url, `bytes=${at}-${at + 511}`);
      for (let j = 8; j + 40 <= box.length; j++) {
        if (String.fromCharCode(...box.subarray(j, j + 4)) !== "mvhd") continue;
        const isLong = box[j + 4] === 1;
        const scale = uint32(box, j + (isLong ? 24 : 16));
        const length = isLong ? uint64(box, j + 28) : uint32(box, j + 20);
        return scale > 0 && length > 0 ? length / scale : null;
      }
      return null;
    }
    if (size < 8) return null;
    at += size;
  }
  return null;
}

/**
 * Browser recordings are WebM files with no length in the header, so find the
 * start time of the last chunk ("cluster"), then the last block inside it.
 */
async function webmSeconds(url: string): Promise<number | null> {
  const tail = await readBytes(url, "bytes=-8000000");
  for (let i = tail.length - 12; i >= 0; i--) {
    if (tail[i] !== 0x1f || uint32(tail, i) !== 0x1f43b675) continue;
    const sizeBytes = Math.clz32(tail[i + 4]) - 24 + 1;
    let at = i + 4 + sizeBytes;
    if (tail[at] !== 0xe7) continue;
    const length = tail[at + 1] & 0x7f;
    let start = 0;
    for (let j = 0; j < length; j++) start = start * 256 + tail[at + 2 + j];
    at += 2 + length;

    let last = 0;
    while (at + 12 < tail.length) {
      const id = tail[at];
      const width = Math.clz32(tail[at + 1]) - 24 + 1;
      if (width > 8 || (id !== 0xa3 && id !== 0xa0)) break;
      let size = tail[at + 1] & (0xff >> width);
      for (let j = 1; j < width; j++) size = size * 256 + tail[at + 1 + j];
      const body = at + 1 + width;
      if (id === 0xa3) last = Math.max(last, view(tail).getInt16(body + 1));
      at = body + size;
    }
    return (start + last) / 1000;
  }
  return null;
}
