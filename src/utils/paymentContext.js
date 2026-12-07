import { checkout } from './paymentCore';
import { store, take } from './paymentTransport';
let current = null;
export function saveCheckout(code, response) {
  const instruction = checkout(response, window.location.origin, code);
  current = { code, instruction, login: localStorage.getItem('token') };
}
export function getCheckout(code) {
  return current && current.code === code && current.login && current.login === localStorage.getItem('token') ? current.instruction : null;
}

export async function transferCheckout(code) {
  const instruction = getCheckout(code);
  if (!instruction) throw new Error('Payment instruction unavailable');
  await store(code, instruction);
}

export async function restoreCheckout(code) {
  const instruction = await take(code);
  const login = localStorage.getItem('token');
  current = instruction && login ? { code, instruction, login } : null;
}

export function clearCheckout(code) {
  if (current && current.code === code) current = null;
}
