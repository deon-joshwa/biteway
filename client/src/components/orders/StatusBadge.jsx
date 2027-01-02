import { prettyStatus } from '../../utils/orderStatus.js';

/**
 * Semantic status pill: delivered uses the green "open" tint, cancelled the
 * coral "closed" tint, in-progress statuses a neutral micro tint.
 */
export default function StatusBadge({ status }) {
  const cls = status === 'DELIVERED' ? 'open' : status === 'CANCELLED' ? 'closed' : 'price';
  return <span className={`badge ${cls}`}>{prettyStatus(status)}</span>;
}
