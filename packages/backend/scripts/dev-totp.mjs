// LOCAL ONLY. Prints the current 6-digit 2-step code for the base32 key shown at enrolment:
//   node packages/backend/scripts/dev-totp.mjs "ABCD EFGH ..."
import { createHmac } from "node:crypto";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const key = (process.argv[2] ?? "").replace(/[\s=]/g, "").toUpperCase();
if (!key) {
  console.error('Usage: node dev-totp.mjs "<key shown on the 2-step setup screen>"');
  process.exit(1);
}
let bits = "";
for (const ch of key) bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
const bytes = [];
for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(Number.parseInt(bits.slice(i, i + 8), 2));
const counter = Buffer.alloc(8);
counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
const h = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
const o = (h[19] ?? 0) & 15;
const n =
  (((h[o] ?? 0) & 0x7f) << 24) | ((h[o + 1] ?? 0) << 16) | ((h[o + 2] ?? 0) << 8) | (h[o + 3] ?? 0);
console.log(String(n % 1_000_000).padStart(6, "0"));
