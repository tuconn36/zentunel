import request from './request';
import { getOrderDetail, checkOrderStatus } from './shop';

export { getOrderDetail, checkOrderStatus };

// Thông tin nhận tiền. `bank` phải đúng tên trong danh sách ngân hàng của SePay/VietQR.
export const SEPAY_CONFIG = {
  bank: 'VietinBank',
  acc: '105876958839',
  name: 'HÀ ANH TÚ',
  template: 'compact'
};

// Trạng thái đơn (V2Board): 0 chờ thanh toán, 1 đang xử lý, 2 đã hủy, 3 hoàn tất, 4 đã giảm trừ
export const ORDER_STATUS = { PENDING: 0, PROCESSING: 1, CANCELED: 2, COMPLETED: 3, DISCOUNTED: 4 };

export function isPaidStatus(status) {
  const s = Number(status);
  return s === ORDER_STATUS.COMPLETED || s === ORDER_STATUS.DISCOUNTED;
}

export function buildSepayQr({ bank, acc, amount, des, template } = {}) {
  const params = new URLSearchParams({
    acc: acc || SEPAY_CONFIG.acc,
    bank: bank || SEPAY_CONFIG.bank,
    amount: String(Math.round(Number(amount) || 0)),
    des: des || '',
    template: template || SEPAY_CONFIG.template
  });
  return `https://qr.sepay.vn/img?${params.toString()}`;
}

export function fetchSepayConfig() {
  return request({
    url: '/user/comm/config',
    method: 'get'
  });
}
