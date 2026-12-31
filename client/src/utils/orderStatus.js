// Client-side mirror of the server status machine (docs/api.md + the
// BACKEND actor rules in docs/decisions.md). The server is authoritative:
// graph-invalid transitions return 409 INVALID_TRANSITION and
// role-insufficient ones 403 FORBIDDEN.
export const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
export const TERMINAL_STATUSES = ['DELIVERED', 'CANCELLED'];

export function isTerminalStatus(status) {
  return TERMINAL_STATUSES.includes(status);
}

export function prettyStatus(status) {
  return String(status || '').replaceAll('_', ' ').toLowerCase();
}

const FORWARD = {
  PLACED: ['CONFIRMED'],
  CONFIRMED: ['PREPARING'],
  PREPARING: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
};

// Statuses `role` may move an order to from `status` (real-API actor matrix):
// - customer: cancel own order from PLACED only
// - restaurant_staff: forward steps, plus cancel from PLACED/CONFIRMED
// - admin: forward steps, plus cancel from any non-terminal state
// Omitting `role` keeps the previous admin behaviour for existing callers.
export function allowedNextStatuses(status, role = 'admin') {
  if (isTerminalStatus(status)) return [];
  const next = role === 'restaurant_staff' || role === 'admin' ? [...(FORWARD[status] || [])] : [];
  const canCancel =
    role === 'admin' ||
    (role === 'restaurant_staff' && (status === 'PLACED' || status === 'CONFIRMED')) ||
    (role === 'customer' && status === 'PLACED');
  if (canCancel) next.push('CANCELLED');
  return next;
}

export function nextStatuses(status, role = 'admin') {
  return allowedNextStatuses(status, role);
}
