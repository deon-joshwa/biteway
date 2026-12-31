import { ORDER_STATUSES, prettyStatus } from '../../utils/orderStatus.js';

export default function OrderTimeline({ order }) {
  const history = new Map((order.statusHistory || []).map((h) => [h.status, h.at]));
  const cancelled = order.status === 'CANCELLED';
  const steps = cancelled ? [...ORDER_STATUSES.slice(0, 1), 'CANCELLED'] : ORDER_STATUSES;
  const currentIndex = steps.indexOf(order.status);

  return (
    <ol className="timeline" aria-label="Order progress">
      {steps.map((status, i) => {
        const done = cancelled ? status !== 'CANCELLED' && i <= currentIndex : i < currentIndex;
        const current = status === order.status;
        const at = history.get(status);
        return (
          <li key={status} className={`${done ? 'done' : ''} ${current ? 'current' : ''}`}>
            <span className="timeline-dot" aria-hidden="true" />
            <span>
              <span style={{ textTransform: 'capitalize' }}>{prettyStatus(status)}</span>
              {at ? (
                <span className="card-meta" style={{ display: 'block' }}>
                  {new Date(at).toLocaleString('en-IN')}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
