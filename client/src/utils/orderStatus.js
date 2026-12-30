// Client-side mirror of the status machine in docs/api.md. The server is
// authoritative: it rejects any other transition with 409 INVALID_TRANSITION.
export const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
export const TERMINAL_STATUSES = ['DELIVERED', 'CANCELLED'];

export function isTerminalStatus(status) {
  return TERMINAL_STATUSES.includes(status);
}

export function prettyStatus(status) {
  return String(status || '').replaceAll('_', ' ').toLowerCase();
}

// Statuses that may follow `status` for staff/admin (admin may also cancel any non-terminal state).
export function nextStatuses(status) {
  switch (status) {
    case 'PLACED':
      return ['CONFIRMED', 'CANCELLED'];
    case 'CONFIRMED':
      return ['PREPARING', 'CANCELLED'];
    case 'PREPARING':
      return ['OUT_FOR_DELIVERY', 'CANCELLED'];
    case 'OUT_FOR_DELIVERY':
      return ['DELIVERED', 'CANCELLED'];
    default:
      return [];
  }
}
