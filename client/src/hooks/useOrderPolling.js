import { useCallback, useEffect, useRef, useState } from 'react';
import * as orderApi from '../services/orderApi.js';
import { toApiError } from '../utils/apiError.js';
import { isTerminalStatus } from '../utils/orderStatus.js';

/**
 * Loads an order and re-fetches every `intervalMs` (default 30s, docs/api.md)
 * while the order is non-terminal. Polling stops permanently on DELIVERED/CANCELLED.
 */
export function useOrderPolling(orderId, { intervalMs = 30000 } = {}) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const terminalRef = useRef(false);

  const refetch = useCallback(async () => {
    if (!orderId) return null;
    try {
      const res = await orderApi.get(orderId);
      setOrder(res.order);
      setError('');
      if (isTerminalStatus(res.order.status)) terminalRef.current = true;
      return res.order;
    } catch (e) {
      setError(toApiError(e, 'Could not load this order.').message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    terminalRef.current = false;
    setLoading(true);
    refetch();
  }, [refetch]);

  useEffect(() => {
    if (!orderId || order?.status && isTerminalStatus(order.status)) return undefined;
    const timer = setInterval(() => {
      if (!terminalRef.current) refetch();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [orderId, intervalMs, order?.status, refetch]);

  return { order, loading, error, refetch, isTerminal: Boolean(order && isTerminalStatus(order.status)) };
}
