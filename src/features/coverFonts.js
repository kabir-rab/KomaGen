// Open-licence (OFL) fonts for title pages, bundled so they work offline and in exports.
import bangers from '@fontsource/bangers/files/bangers-latin-400-normal.woff2?url';
import anton from '@fontsource/anton/files/anton-latin-400-normal.woff2?url';
import russo from '@fontsource/russo-one/files/russo-one-latin-400-normal.woff2?url';
import marker from '@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2?url';
import bebas from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2?url';
import block from '@fontsource/rubik-mono-one/files/rubik-mono-one-latin-400-normal.woff2?url';
import fredoka from '@fontsource/fredoka/files/fredoka-latin-700-normal.woff2?url';
import baloo from '@fontsource/baloo-2/files/baloo-2-latin-700-normal.woff2?url';
import righteous from '@fontsource/righteous/files/righteous-latin-400-normal.woff2?url';
import oswald from '@fontsource/oswald/files/oswald-latin-700-normal.woff2?url';

const FILES = { bangers, anton, russo, marker, bebas, block, fredoka, baloo, righteous, oswald };

/** CSS family name for a key of FILES. */
export const coverFamily = (key) => `"KG ${key}"`;

let loading;
/** Loads every title font once. A font that fails to load falls back to the system font. */
export function loadCoverFonts() {
  loading ||= Promise.all(Object.entries(FILES).map(async ([key, url]) => {
    try {
      const face = new FontFace(`KG ${key}`, `url(${url})`);
      document.fonts.add(await face.load());
    } catch { /* fallback font */ }
  }));
  return loading;
}
