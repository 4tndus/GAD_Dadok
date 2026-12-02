const crypto = require('crypto');

// Using DB_ENCRYPTION_KEY or a default fallback if not configured
const ENCRYPTION_KEY = process.env.DB_ENCRYPTION_KEY || 'dadok_secret_encryption_key_2026_32bytes_long!'; 
const IV_LENGTH = 16; // For AES, this is always 16

/**
 * Encrypts clear text into AES-256-cbc cipher text
 * @param {string} text - Plain text
 * @returns {string} iv_hex:encrypted_hex
 */
function encrypt(text) {
  if (!text) return text;
  
  try {
    // Ensure key is exactly 32 bytes
    let key = Buffer.from(ENCRYPTION_KEY, 'utf8');
    if (key.length < 32) {
      key = Buffer.concat([key, Buffer.alloc(32 - key.length)], 32);
    } else if (key.length > 32) {
      key = key.slice(0, 32);
    }

    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(text, 'utf8');
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch (error) {
    console.error('Encryption failed:', error.message);
    return text;
  }
}

/**
 * Decrypts AES-256-cbc cipher text back to clear text
 * If decryption fails or text is not encrypted, returns original text
 * @param {string} text - iv_hex:encrypted_hex
 * @returns {string} Decrypted plain text
 */
function decrypt(text) {
  if (!text) return text;
  
  try {
    // If it does not contain a colon, it's not our encrypted format
    if (!text.includes(':')) {
      return text;
    }

    // Ensure key is exactly 32 bytes
    let key = Buffer.from(ENCRYPTION_KEY, 'utf8');
    if (key.length < 32) {
      key = Buffer.concat([key, Buffer.alloc(32 - key.length)], 32);
    } else if (key.length > 32) {
      key = key.slice(0, 32);
    }

    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift(), 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    
    // Check if lengths are correct
    if (iv.length !== IV_LENGTH) {
      return text;
    }

    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString('utf8');
  } catch (error) {
    console.warn('Decryption failed, returning original text:', error.message);
    return text;
  }
}

module.exports = { encrypt, decrypt };
