import { checkout } from './paymentCore';
let current = null;
export function saveCheckout(code, response) {
  const instruction = checkout(response, window.location.origin, code);
  current = { code, instruction, login: localStorage.getItem('token') };
}
export function getCheckout(code) {
  return current && current.code === code && current.login && current.login === localStorage.getItem('token') ? current.instruction : null;
}

export function clearCheckout(code) {
  if (current && current.code === code) current = null;
}
