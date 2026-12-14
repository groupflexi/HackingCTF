/* gada.priyank - time-based one-time passwords (RFC 6238, SHA-1, 30 s, 6 digits).
 * The Authenticator app and the Tweet login both use this, so the codes are real.
 */
(function () {
  'use strict';
  const HH = window.HH;

  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function base32ToBytes(text) {
    let bits = 0;
    let value = 0;
    const out = [];
    for (const ch of text.replace(/=+$/, '').toUpperCase()) {
      const idx = B32.indexOf(ch);
      if (idx < 0) continue;
      value = ((value << 5) | idx) & 0x3ffff;
      bits += 5;
      if (bits >= 8) {
        out.push((value >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  }

  HH.TWEET_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

  // Returns a 6-digit code for the 30 s window containing `atMs`, or null if Web Crypto is missing.
  HH.totp = async function (secret, atMs = Date.now()) {
    const subtle = window.crypto && window.crypto.subtle;
    if (!subtle) return null;
    const step = Math.floor(atMs / 30000);
    const counter = new Uint8Array(8);
    const view = new DataView(counter.buffer);
    view.setUint32(0, Math.floor(step / 4294967296));
    view.setUint32(4, step >>> 0);
    const key = await subtle.importKey('raw', base32ToBytes(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sig = new Uint8Array(await subtle.sign('HMAC', key, counter));
    const o = sig[19] & 0x0f;
    const bin = ((sig[o] & 0x7f) * 16777216) + (sig[o + 1] << 16) + (sig[o + 2] << 8) + sig[o + 3];
    return String(bin % 1000000).padStart(6, '0');
  };

  // Accepts the code from the current window or the neighbouring one (clock drift).
  HH.verifyTotp = async function (secret, code) {
    const clean = String(code || '').replace(/\s+/g, '');
    for (const off of [-30000, 0, 30000]) {
      const expected = await HH.totp(secret, Date.now() + off);
      if (expected !== null && expected === clean) return true;
    }
    return false;
  };
})();
