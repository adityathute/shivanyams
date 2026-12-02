/* File Location: shivanyams/src/components/tools/generators/qr/qrCode.ts
 * Reference Repositories: shivanya-sdk v1.0.0 (branch sdk-v2); shivanya-auth v1.0.0 (branch auth-v2)
 * Repository Commit: 14e80d1420e5d2be9e38ec3328b0d6b9a8c0b3fe
 * Both repositories are read-only references.
 * Cleanup Status: Cleanup Pending
 * Cleanup Info: Dependency-free QR version 4-L byte-mode encoder with optional UTF-8 ECI, Reed-Solomon error correction and four-module quiet zone. Fixed mask 0, limited to 78 ASCII or 77 UTF-8 bytes.
 */
// QR version 4-L: 33 x 33 modules, one block of 80 data and 20 parity codewords.
export function makeQr(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const eci = bytes.some(b => b >= 128);
  if (!bytes.length || bytes.length > (eci ? 77 : 78)) throw new Error("length");
  const bits: number[] = [];
  const append = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  if (eci) { append(7, 4); append(26, 8); }
  append(4, 4); append(bytes.length, 8);
  for (const b of bytes) append(b, 8);
  append(0, Math.min(4, 640 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((n, b) => n * 2 + b, 0));
  for (let p = 0; data.length < 80; p++) data.push(p % 2 ? 0x11 : 0xec);
  const multiply = (a: number, b: number) => {
    let z = 0;
    while (b) { if (b & 1) z ^= a; b >>>= 1; a = (a << 1) ^ ((a >>> 7) * 0x11d); }
    return z;
  };
  let generator = [1], root = 1;
  for (let k = 0; k < 20; k++) {
    const next = Array(generator.length + 1).fill(0) as number[];
    generator.forEach((g, i) => { next[i] ^= g; next[i + 1] ^= multiply(g, root); });
    generator = next; root = multiply(root, 2);
  }
  const remainder = [...data, ...Array(20).fill(0)];
  for (let i = 0; i < 80; i++) {
    const factor = remainder[i];
    generator.forEach((g, j) => { remainder[i + j] ^= multiply(g, factor); });
  }
  const codewords = [...data, ...remainder.slice(80)];
  const size = 33;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false) as boolean[]);
  const reserved = matrix.map(row => row.slice());
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) { matrix[y][x] = dark; reserved[y][x] = true; }
  };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(26 + dx, 26 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  const format = 0x77c4; // level L, mask 0, BCH encoded and XOR masked
  const bit = (i: number) => ((format >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
  let index = 0, upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < size; vertical++) {
      const y = upward ? size - 1 - vertical : vertical;
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        if (reserved[y][x]) continue;
        const value = index < codewords.length * 8 && ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) !== 0;
        matrix[y][x] = value !== ((x + y) % 2 === 0);
        index++;
      }
    }
    upward = !upward;
  }
  return matrix;
}

export function qrPng(matrix: boolean[][], moduleSize = 12): Promise<Blob> {
  const quiet = 4, size = (matrix.length + 2 * quiet) * moduleSize;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas"));
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = "#000";
  matrix.forEach((row, y) => row.forEach((dark, x) => {
    if (dark) ctx.fillRect((x + quiet) * moduleSize, (y + quiet) * moduleSize, moduleSize, moduleSize);
  }));
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    canvas.width = canvas.height = 0;
    if (blob) resolve(blob); else reject(new Error("canvas"));
  }, "image/png"));
}
