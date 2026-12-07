function parseQuery(query) {
  if (!query || typeof query.type !== 'string' || !['order', 'deposit'].includes(query.type) || typeof query.code !== 'string' || !query.code.trim()) return null;
  return { type: query.type, code: query.code };
}
function matches(type, code, record) { return !!record && (type === 'order' ? record.trade_no : record.payment_code) === code; }
function timestamp(value) {
  if (typeof value === 'number' || (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value))) {
    const n = Number(value) * 1000;
    return Number.isFinite(n) && n > 0 && n <= 8640000000000000 ? n : 0;
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) return 0;
  const n = Date.parse(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}
function deadline(record) {
  const created = timestamp(record.created_at), expires = timestamp(record.expires_at);
  return created ? (expires ? Math.min(created + 1800000, expires) : created + 1800000) : 0;
}
function parseStatus(value) {
  return (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 4) ||
    (typeof value === 'string' && /^[0-4]$/.test(value)) ? Number(value) : null;
}
function isPendingExpired(record, now = Date.now()) {
  if (!record || parseStatus(record.status) !== 0) return false;
  const expires = deadline(record);
  return expires > 0 && now >= expires;
}
function checkout(response, origin, code) {
  if (response && response.type === -1 && response.data === true) return { type: -1 };
  if (response && response.type === 0 && typeof response.data === 'string' && response.data) return { type: 0, data: response.data };
  if (response && response.type === 1 && typeof response.data === 'string') {
    let url; try { url = new URL(response.data, origin); } catch (_) { throw new Error('Invalid payment URL'); }
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid payment URL');
    const local = (url.origin === origin || url.origin === 'https://zentunel.id.vn') && url.pathname === '/payment.html';
    if (local) {
      const fragment = new URLSearchParams(url.hash.slice(1));
      const references = [...url.searchParams.getAll('code'), ...url.searchParams.getAll('trade_no'), ...fragment.getAll('code'), ...fragment.getAll('trade_no')];
      const sessions = [...url.searchParams.getAll('session'), ...fragment.getAll('session')];
      if (references.length !== 1 || references[0] !== code || sessions.length !== 1 || !/^[0-9a-f]{64}$/.test(sessions[0])) return { type: 1, local: true };
      return { type: 1, local: true, session: sessions[0] };
    }
    return { type: 1, data: response.data, local };
  }
  throw new Error('Invalid checkout response');
}
function statusText(status) { return ({0:'Đang chờ thanh toán',1:'Đã nhận giao dịch, đang xử lý',2:'Đã hủy',3:'Thanh toán thành công',4:'Đã quy đổi'})[parseStatus(status)] || 'Trạng thái không xác định'; }
module.exports = { parseQuery, matches, timestamp, deadline, checkout, statusText, parseStatus, isPendingExpired };
