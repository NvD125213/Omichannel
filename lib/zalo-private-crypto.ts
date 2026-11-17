/**
 * Mã hóa hộp thư Zalo riêng, chạy hoàn toàn trong trình duyệt.
 *
 * - Cặp khóa X25519 tạo ở đây; máy chủ chỉ nhận khóa công khai và khóa riêng đã bọc.
 * - Bọc khóa riêng: PBKDF2-SHA256 (600.000 vòng) → AES-256-GCM, một bản bằng mật khẩu hộp thư, một bản bằng mã khôi phục.
 * - Bản mã của cầu nối "zp1:" + base64(khóa tạm 32 | iv 12 | bản mã | tag 16):
 *   khóa AES = HKDF-SHA256(X25519(khóa riêng, khóa tạm), salt = khóa tạm | khóa công khai, info = SEAL_INFO).
 *   Phải khớp `sealForOwner` ở zalogateway (src/crypto.js).
 */
import { x25519 } from "@noble/curves/ed25519.js";

export const SEAL_INFO = "omnihub-zalo-private-v1";
const ITERATIONS = 600_000;
const RECOVERY_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // bỏ I, L, O, 0, 1 cho dễ chép tay

export interface WrappedKey {
  v: 1;
  kdf: "pbkdf2-sha256";
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

/** Ép về ArrayBuffer thuần cho WebCrypto (kiểu Uint8Array mới của TS có thể mang SharedArrayBuffer). */
const buf = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;

export function toB64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

export function fromB64(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
}

function random(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function generateKeyPair(): {
  secretKey: Uint8Array;
  publicKey: Uint8Array;
} {
  const secretKey = x25519.utils.randomSecretKey();
  return { secretKey, publicKey: x25519.getPublicKey(secretKey) };
}

export function publicKeyOf(secretKey: Uint8Array): string {
  return toB64(x25519.getPublicKey(secretKey));
}

async function passphraseKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    buf(enc.encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: buf(salt), iterations },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function wrapSecret(
  secretKey: Uint8Array,
  passphrase: string,
): Promise<WrappedKey> {
  const salt = random(16);
  const iv = random(12);
  const key = await passphraseKey(passphrase, salt, ITERATIONS);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: buf(iv) },
      key,
      buf(secretKey),
    ),
  );
  return {
    v: 1,
    kdf: "pbkdf2-sha256",
    iterations: ITERATIONS,
    salt: toB64(salt),
    iv: toB64(iv),
    ciphertext: toB64(ciphertext),
  };
}

/** Sai mật khẩu thì AES-GCM báo lỗi xác thực: ném lỗi, không trả khóa sai. */
export async function unwrapSecret(
  wrapped: WrappedKey,
  passphrase: string,
): Promise<Uint8Array> {
  const key = await passphraseKey(
    passphrase,
    fromB64(wrapped.salt),
    wrapped.iterations,
  );
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buf(fromB64(wrapped.iv)) },
    key,
    buf(fromB64(wrapped.ciphertext)),
  );
  return new Uint8Array(plain);
}

/** Mã khôi phục 25 ký tự, chia nhóm 5 cho dễ chép. */
export function newRecoveryCode(): string {
  const bytes = random(25);
  const chars = Array.from(
    bytes,
    (b) => RECOVERY_ALPHABET[b % RECOVERY_ALPHABET.length],
  ).join("");
  return chars.match(/.{5}/g)!.join("-");
}

export function normalizeRecoveryCode(value: string): string {
  return (
    value
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .match(/.{1,5}/g)
      ?.join("-") ?? ""
  );
}

async function sealKey(
  shared: Uint8Array,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey(
    "raw",
    buf(shared),
    "HKDF",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: buf(salt),
      info: buf(enc.encode(SEAL_INFO)),
    },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"],
  );
}

export async function openSealed(
  sealed: string,
  secretKey: Uint8Array,
): Promise<string> {
  if (!sealed.startsWith("zp1:"))
    throw new Error("Định dạng bản mã không hỗ trợ");
  const raw = fromB64(sealed.slice(4));
  const ephemeral = raw.subarray(0, 32);
  const iv = raw.subarray(32, 44);
  const body = raw.subarray(44);
  const ownerPublic = x25519.getPublicKey(secretKey);
  const shared = x25519.getSharedSecret(secretKey, ephemeral);
  const salt = new Uint8Array(64);
  salt.set(ephemeral, 0);
  salt.set(ownerPublic, 32);
  const key = await sealKey(shared, salt);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: buf(iv) },
    key,
    buf(body),
  );
  return dec.decode(plain);
}

// Khóa đã mở chỉ giữ trong tab đang dùng (sessionStorage): đóng tab là phải nhập lại mật khẩu
const storageKey = (userId: string) => `zp_private_sk:${userId}`;

export function rememberSecret(userId: string, secretKey: Uint8Array): void {
  try {
    sessionStorage.setItem(storageKey(userId), toB64(secretKey));
  } catch {
    // trình duyệt chặn lưu trữ: vẫn dùng được trong phiên này
  }
}

export function recallSecret(userId: string): Uint8Array | null {
  try {
    const raw = sessionStorage.getItem(storageKey(userId));
    return raw ? fromB64(raw) : null;
  } catch {
    return null;
  }
}

export function forgetSecret(userId: string): void {
  try {
    sessionStorage.removeItem(storageKey(userId));
  } catch {
    // không có gì để xóa
  }
}
