// Photographs SPINE may replace, for websites that show each photograph in one size. A photograph is a fact of the
// website, pic.<id>. Its original is kept at media/<folder>/<id>-w<width>.jpg, where SPINE reads it; a picture chosen in
// SPINE arrives as content/media/<id>.<16 hex>-w<width>.jpg, a JPEG of exactly the same size, before it is published.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export const originalOf = (p) => `media/${p.folder}/${p.id}`;
export const originalFile = (p) => `${originalOf(p)}-w${p.w}.jpg`;
/** The file of a value: the original, or a picture from SPINE. */
export const fileOf = (p, value) => `${value}-w${p.w}.jpg`;
/** Whether a value may be this photograph's: its own original, or a picture made for it. */
export const pictureOk = (p, v) => v === originalOf(p) || new RegExp(`^content/media/${p.id}\\.[a-f0-9]{16}$`).test(v);
/** The value a file name on a page stands for, or null when it is not a picture from SPINE. */
export function uploadedIn(p, src) { const m = new RegExp(`content/media/(${p.id}\\.[a-f0-9]{16})-w${p.w}\\.jpg`).exec(String(src)); return m ? `content/media/${m[1]}` : null; }

/** Width and height from the head of a JPEG, or null when it is not one. */
export function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}
/** What is wrong with a picture for this photograph, or null. */
export function pictureProblem(root, p, v) {
  if (!pictureOk(p, v)) return 'not a picture of this photograph';
  const file = fileOf(p, v), at = path.join(root, file);
  if (!existsSync(at)) return `${file} is not on the website`;
  const s = jpegSize(readFileSync(at));
  return s && s.w === p.w && s.h === p.h ? null : `${file} is not a JPEG of ${p.w} by ${p.h}`;
}
/** The registry's field for a photograph. */
export const pictureField = (p) => ({
  key: `pic.${p.id}`, kind: 'fact', type: 'picture', langs: [], tab: p.tab, section: 'Photographs', group: p.tab, label: p.label, where: p.where, link: p.link, paths: p.paths,
  ...(p.altKey ? { altKey: p.altKey } : {}), value: originalOf(p), variants: [{ s: `w${p.w}`, ext: 'jpg', w: p.w, h: p.h, file: originalFile(p) }], editable: true, protectReason: '', places: p.places, required: true,
});
