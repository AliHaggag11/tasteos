import CryptoJS from 'crypto-js'

const SECRET_KEY = process.env.ENCRYPTION_SECRET || 'default-secret-key-change-in-production'

export function encrypt(text: string): string {
  const encrypted = CryptoJS.AES.encrypt(text, SECRET_KEY).toString()
  return encrypted
}

export function decrypt(encryptedText: string): string {
  const bytes = CryptoJS.AES.decrypt(encryptedText, SECRET_KEY)
  const decrypted = bytes.toString(CryptoJS.enc.Utf8)
  return decrypted
}

