// A TrueType font in which every character it maps draws nothing and takes no room. The lite
// style puts it first in a font-family, with a unicode-range, to delete those characters from
// text it cannot edit: the colon after a form label, the brackets around a guest's name.

const sum = (data: Uint8Array) => {
  const padded = new Uint8Array(Math.ceil(data.length / 4) * 4);
  padded.set(data);
  const view = new DataView(padded.buffer);
  let total = 0;
  for (let i = 0; i < padded.length; i += 4) {
    total = (total + view.getUint32(i)) % 2 ** 32;
  }
  return total;
};

const table = (size: number, fill: (view: DataView) => void) => {
  const bytes = new Uint8Array(size);
  fill(new DataView(bytes.buffer));
  return bytes;
};

const utf16 = (text: string) =>
  new Uint8Array([...text].flatMap((c) => [0, c.codePointAt(0) ?? 0]));

const ascent = 969;
const descent = 242;
const glyphs = 2;

// Format 4 maps each character to glyph 1 through its own segment.
const cmapTable = (codes: number[]) => {
  const segments = [...codes, 0xff_ff];
  const segX2 = segments.length * 2;
  const search = 2 ** Math.floor(Math.log2(segments.length)) * 2;
  const cmapSize = 4 + 8 + 16 + segments.length * 8;
  return table(cmapSize, (v) => {
    v.setUint16(2, 1);
    v.setUint16(4, 3);
    v.setUint16(6, 1);
    v.setUint32(8, 12);
    let o = 12;
    v.setUint16(o, 4);
    v.setUint16(o + 2, cmapSize - 12);
    v.setUint16(o + 6, segX2);
    v.setUint16(o + 8, search);
    v.setUint16(o + 10, Math.log2(search / 2));
    v.setUint16(o + 12, segX2 - search);
    o += 14;
    segments.forEach((code, i) => {
      v.setUint16(o + i * 2, code);
      v.setUint16(o + segX2 + 2 + i * 2, code);
      const delta = code === 0xff_ff ? 1 : (0x1_00_01 - code) % 0x1_00_00;
      v.setUint16(o + segX2 * 2 + 2 + i * 2, delta);
    });
  });
};

const os2Table = (codes: number[]) =>
  table(96, (v) => {
    v.setUint16(0, 4);
    v.setUint16(4, 400);
    v.setUint16(6, 5);
    for (const [at, value] of [
      [10, 650],
      [12, 600],
      [16, 75],
      [18, 650],
      [20, 600],
      [24, 350],
      [26, 50],
      [28, 250],
    ]) {
      v.setInt16(at, value);
    }
    v.setUint32(58, 0x4e_4f_4e_45);
    v.setUint16(62, 0x40);
    v.setUint16(64, codes[0]);
    v.setUint16(66, codes.at(-1) ?? 0);
    v.setInt16(68, ascent);
    v.setInt16(70, -descent);
    v.setUint16(74, ascent);
    v.setUint16(76, descent);
    v.setUint32(78, 1);
    v.setUint16(94, 1);
  });

const nameTable = (family: string) => {
  const strings = [
    [1, family],
    [2, "Regular"],
    [4, family],
    [6, family],
  ] as const;
  const encoded = strings.map(([, text]) => utf16(text));
  const nameHead = 6 + strings.length * 12;
  return table(nameHead + encoded.reduce((n, e) => n + e.length, 0), (v) => {
    v.setUint16(2, strings.length);
    v.setUint16(4, nameHead);
    let at = 0;
    strings.forEach(([id], i) => {
      const o = 6 + i * 12;
      v.setUint16(o, 3);
      v.setUint16(o + 2, 1);
      v.setUint16(o + 4, 0x04_09);
      v.setUint16(o + 6, id);
      v.setUint16(o + 8, encoded[i].length);
      v.setUint16(o + 10, at);
      new Uint8Array(v.buffer).set(encoded[i], nameHead + at);
      at += encoded[i].length;
    });
  });
};

// The sfnt wrapper: a table directory, the tables 4-byte aligned, and the head checksum.
const pack = (tables: [string, Uint8Array][]) => {
  const dir = 12 + tables.length * 16;
  const offsets: number[] = [];
  let size = dir;
  for (const [, data] of tables) {
    offsets.push(size);
    size += Math.ceil(data.length / 4) * 4;
  }
  const font = new Uint8Array(size);
  const v = new DataView(font.buffer);
  const range = 2 ** Math.floor(Math.log2(tables.length)) * 16;
  v.setUint32(0, 0x00_01_00_00);
  v.setUint16(4, tables.length);
  v.setUint16(6, range);
  v.setUint16(8, Math.log2(range / 16));
  v.setUint16(10, tables.length * 16 - range);
  tables.forEach(([tag, data], i) => {
    const o = 12 + i * 16;
    for (let c = 0; c < 4; c++) {
      v.setUint8(o + c, tag.codePointAt(c) ?? 0);
    }
    v.setUint32(o + 4, sum(data));
    v.setUint32(o + 8, offsets[i]);
    v.setUint32(o + 12, data.length);
    font.set(data, offsets[i]);
  });
  const headAt = offsets[tables.findIndex(([tag]) => tag === "head")];
  v.setUint32(headAt + 8, (0xb1_b0_af_ba - sum(font) + 2 ** 32) % 2 ** 32);
  return font;
};

export const blankFont = (chars: string, family = "Blank") => {
  const codes = [
    ...new Set([...chars].map((c) => c.codePointAt(0) ?? 0)),
  ].toSorted((a, b) => a - b);
  const head = table(54, (v) => {
    v.setUint32(0, 0x00_01_00_00);
    v.setUint32(4, 0x00_01_00_00);
    v.setUint32(12, 0x5f_0f_3c_f5);
    v.setUint16(16, 0x00_0b);
    v.setUint16(18, 1000);
    v.setUint16(46, 8);
    v.setInt16(48, 2);
  });
  const hhea = table(36, (v) => {
    v.setUint32(0, 0x00_01_00_00);
    v.setInt16(4, ascent);
    v.setInt16(6, -descent);
    v.setInt16(18, 1);
    v.setUint16(34, glyphs);
  });
  const maxp = table(32, (v) => {
    v.setUint32(0, 0x00_01_00_00);
    v.setUint16(4, glyphs);
    v.setUint16(14, 2);
  });
  const post = table(32, (v) => v.setUint32(0, 0x00_03_00_00));
  const font = pack([
    ["OS/2", os2Table(codes)],
    ["cmap", cmapTable(codes)],
    ["glyf", new Uint8Array(4)],
    ["head", head],
    ["hhea", hhea],
    ["hmtx", new Uint8Array(glyphs * 4)],
    ["loca", new Uint8Array((glyphs + 1) * 2)],
    ["maxp", maxp],
    ["name", nameTable(family)],
    ["post", post],
  ]);
  return Buffer.from(font).toString("base64");
};
