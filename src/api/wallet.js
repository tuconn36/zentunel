import request from './request';

export function getUserConfig() {
  return request({ url: '/user/comm/config', method: 'get' });
}

export function getDepositMethods() {
  return request({ url: '/user/deposit/methods', method: 'get' });
}

export function createOrderDeposit(amount) {
  return request({ url: '/user/order/save', method: 'post', data: { period: 'deposit', deposit_amount: amount, plan_id: 0 } });
}

export function createSepayDeposit(amount, method) {
  return request({ url: '/user/deposit/create', method: 'post', data: { amount, method } });
}

export function getDeposits() {
  return request({ url: '/user/deposit/fetch', method: 'get' });
}

export function getDeposit(code) {
  return request({ url: '/user/deposit/detail', method: 'get', params: { code } });
}
