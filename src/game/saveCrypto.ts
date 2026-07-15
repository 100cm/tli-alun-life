/**
 * 存档密封：AES-GCM + PBKDF2
 * 客户端密钥仅能防「随手改 localStorage」，无法防逆向后的专业篡改。
 */

const SECRET =
  'tli-alun-life::伦哥哥·追美·v2::xAI-guard-7f3a9c2e' +
  '::do-not-edit-saves-casually'

const ITERATIONS = 120_000

function b64Encode(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function b64Decode(b64: string): Uint8Array {
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

export type SealedEnvelope = {
  v: 2
  /** salt */
  s: string
  /** iv */
  i: string
  /** ciphertext (+ GCM tag) */
  c: string
}

export function isSealedEnvelope(raw: string): boolean {
  try {
    const o = JSON.parse(raw) as Partial<SealedEnvelope>
    return o.v === 2 && typeof o.s === 'string' && typeof o.i === 'string' && typeof o.c === 'string'
  } catch {
    return false
  }
}

async function deriveKey(salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SECRET),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** 加密明文 JSON 字符串 */
export async function sealPayload(plainText: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(salt)
  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    new TextEncoder().encode(plainText),
  )
  const envelope: SealedEnvelope = {
    v: 2,
    s: b64Encode(salt),
    i: b64Encode(iv),
    c: b64Encode(new Uint8Array(cipherBuf)),
  }
  return JSON.stringify(envelope)
}

/**
 * 解密；失败（含篡改）返回 null
 */
export async function openPayload(sealed: string): Promise<string | null> {
  try {
    if (!isSealedEnvelope(sealed)) return null
    const env = JSON.parse(sealed) as SealedEnvelope
    const salt = b64Decode(env.s)
    const iv = b64Decode(env.i)
    const cipher = b64Decode(env.c)
    if (iv.length !== 12 || salt.length < 8 || cipher.length < 16) return null
    const key = await deriveKey(salt)
    const plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv.buffer as ArrayBuffer },
      key,
      cipher.buffer as ArrayBuffer,
    )
    return new TextDecoder().decode(plainBuf)
  } catch {
    // 解密失败 / tag 校验失败 = 篡改或损坏
    return null
  }
}
