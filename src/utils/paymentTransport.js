// Chuyển chỉ dẫn thanh toán từ SPA sang /payment.html (cùng origin) qua sessionStorage.
// - Dữ liệu được mã hóa AES-GCM, khóa lấy từ token đăng nhập + mã giao dịch,
//   nên không lưu session ở dạng rõ và không dùng được khi đổi tài khoản.
// - Chỉ dùng một lần (take xóa ngay) và hết hạn sau 60 giây.
// Viết dạng CommonJS (module.exports) để test chạy được trong vm mà không cần bundler.
const STORAGE_KEY = 'zentunel.payment.transfer';
const TTL_MS = 60000;

const encode = text => new TextEncoder().encode(text);
const toHex = bytes => Array.from(bytes, b => (b < 16 ? '0' : '') + b.toString(16)).join('');
const fromHex = text => {
  if (typeof text !== 'string' || text.length % 2 || !/^[0-9a-f]*$/.test(text)) throw new Error('Invalid data');
  const out = new Uint8Array(text.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(text.slice(i * 2, i * 2 + 2), 16);
  return out;
};
// JSON chỉ gồm ký tự ASCII để giải mã không cần TextDecoder.
const asciiJson = value => JSON.stringify(value).replace(/[\u007f-\uffff]/g, c => '\\u' + ('0000' + c.charCodeAt(0).toString(16)).slice(-4));
const bytesToText = bytes => Array.from(bytes, b => String.fromCharCode(b)).join('');

async function deriveKey(token, code) {
  const digest = await crypto.subtle.digest('SHA-256', encode('zentunel-payment-v1\n' + token + '\n' + code));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

async function store(code, instruction) {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('Not logged in');
  if (typeof code !== 'string' || !code) throw new Error('Invalid payment code');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(token, code);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: encode(code) }, key, encode(asciiJson({ code, instruction })));
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, created: Date.now(), iv: toHex(iv), data: toHex(new Uint8Array(cipher)) }));
}

async function take(code) {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY); // dùng một lần, kể cả khi lấy thất bại
  const token = localStorage.getItem('token');
  if (!raw || !token || typeof code !== 'string' || !code) return null;
  try {
    const entry = JSON.parse(raw);
    const age = Date.now() - entry.created;
    if (!entry || entry.v !== 1 || !Number.isFinite(age) || age < 0 || age > TTL_MS) return null;
    const key = await deriveKey(token, code);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(entry.iv), additionalData: encode(code) }, key, fromHex(entry.data));
    const parsed = JSON.parse(bytesToText(new Uint8Array(plain)));
    return parsed && parsed.code === code && parsed.instruction ? parsed.instruction : null;
  } catch (_) {
    return null;
  }
}

module.exports = { store, take };
