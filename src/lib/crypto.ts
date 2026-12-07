const memoryKeys = new Map<string, string>();

function toB64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromB64(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getMasterKey(): Promise<CryptoKey | null> {
  if (!crypto?.subtle) return null;
  const { dbGet, dbPut } = await import('./db');
  const existing = await dbGet<{ id: string; key: CryptoKey }>('kv', 'ai-master-key');
  if (existing?.key) return existing.key;
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  await dbPut('kv', { id: 'ai-master-key', key });
  return key;
}

/**
 * Encrypts an API key at rest with AES-GCM. The non-extractable CryptoKey lives
 * in IndexedDB, so the ciphertext is not readable as plain text by casual
 * inspection (WebView storage, backups, logs). This is device-level protection,
 * not a substitute for a hardware keystore; the UI says so explicitly.
 */
export async function encryptSecret(plain: string): Promise<{ iv: string; data: string }> {
  const key = await getMasterKey();
  if (!key) throw new Error('Verschlüsselung wird auf diesem Gerät nicht unterstützt.');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plain);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return { iv: toB64(iv), data: toB64(new Uint8Array(cipher)) };
}

export async function decryptSecret(payload: { iv: string; data: string }): Promise<string> {
  const key = await getMasterKey();
  if (!key) throw new Error('Verschlüsselung wird auf diesem Gerät nicht unterstützt.');
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(payload.iv) },
    key,
    fromB64(payload.data),
  );
  return new TextDecoder().decode(plain);
}

export interface StoredSecret {
  id: string;
  iv: string;
  data: string;
  updatedAt: string;
}

const secretId = (provider: string) => `ai-key:${provider}`;

export async function saveApiKey(provider: string, key: string, persist = true): Promise<void> {
  if (!persist) {
    memoryKeys.set(secretId(provider), key);
    return;
  }
  const encrypted = await encryptSecret(key);
  const { dbPut } = await import('./db');
  await dbPut<StoredSecret>('secrets', {
    id: secretId(provider),
    ...encrypted,
    updatedAt: new Date().toISOString(),
  });
  memoryKeys.set(secretId(provider), key);
}

export async function loadApiKey(provider: string): Promise<string | null> {
  const cached = memoryKeys.get(secretId(provider));
  if (cached) return cached;
  const { dbGet } = await import('./db');
  const record = await dbGet<StoredSecret>('secrets', secretId(provider));
  if (!record) return null;
  try {
    const key = await decryptSecret(record);
    memoryKeys.set(secretId(provider), key);
    return key;
  } catch {
    return null;
  }
}

export async function deleteApiKey(provider: string): Promise<void> {
  memoryKeys.delete(secretId(provider));
  const { dbDelete } = await import('./db');
  await dbDelete('secrets', secretId(provider)).catch(() => undefined);
}

export function clearSessionKeys(): void {
  memoryKeys.clear();
}

/** PBKDF2 password hashing for the optional local account (no plaintext ever stored). */
export async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
  const usedSalt = salt ?? toB64(crypto.getRandomValues(new Uint8Array(16)));
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromB64(usedSalt), iterations: 210000, hash: 'SHA-256' },
    material,
    256,
  );
  return { hash: toB64(new Uint8Array(bits)), salt: usedSalt };
}

export async function verifyPassword(password: string, hash: string, salt: string): Promise<boolean> {
  const next = await hashPassword(password, salt);
  return next.hash === hash;
}
