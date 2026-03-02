import crypto from 'crypto';

function normalizeKey(secret) {
  if (!secret) {
    throw new Error('CONFIG_ENCRYPTION_KEY is required');
  }

  return crypto.createHash('sha256').update(secret).digest();
}

export function encryptString(plainText, secret) {
  if (!plainText) return '';

  const key = normalizeKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptString(payload, secret) {
  if (!payload) return '';

  const [ivPart, tagPart, cipherPart] = payload.split(':');
  const key = normalizeKey(secret);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivPart, 'base64'));
  decipher.setAuthTag(Buffer.from(tagPart, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherPart, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

export function maskSecret(value) {
  if (!value) return '';
  if (value.length <= 8) return '*'.repeat(value.length);
  return `${value.slice(0, 4)}${'*'.repeat(Math.max(4, value.length - 8))}${value.slice(-4)}`;
}
