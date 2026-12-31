const STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];

// Forward (non-cancel) transitions allowed for staff and admin.
const FORWARD_TRANSITIONS = {
  PLACED: ['CONFIRMED'],
  CONFIRMED: ['PREPARING'],
  PREPARING: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

/**
 * Is from -> to a transition that exists in the graph for anyone?
 * Cancellation exists from every non-terminal state (admin-only from
 * PREPARING onwards, role rules live in allowedNextStatuses).
 */
function isGraphTransition(from, to) {
  if ((FORWARD_TRANSITIONS[from] || []).includes(to)) return true;
  return to === 'CANCELLED' && from !== 'DELIVERED' && from !== 'CANCELLED';
}

/**
 * Statuses the given role may move an order to from its current status.
 * - customer: cancel only from PLACED
 * - restaurant_staff: forward steps, plus cancel from PLACED/CONFIRMED
 * - admin: forward steps, plus cancel from any non-terminal state
 */
function allowedNextStatuses(from, role) {
  if (from === 'DELIVERED' || from === 'CANCELLED') return [];

  const next =
    role === 'restaurant_staff' || role === 'admin' ? [...(FORWARD_TRANSITIONS[from] || [])] : [];
  const canCancel =
    role === 'admin' ||
    (role === 'restaurant_staff' && (from === 'PLACED' || from === 'CONFIRMED')) ||
    (role === 'customer' && from === 'PLACED');
  if (canCancel) next.push('CANCELLED');
  return next;
}

function canTransition(from, to, role) {
  return allowedNextStatuses(from, role).includes(to);
}

module.exports = { STATUSES, FORWARD_TRANSITIONS, isGraphTransition, allowedNextStatuses, canTransition };
