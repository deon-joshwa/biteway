import { render, screen, waitFor } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Orders from '../src/pages/Orders.jsx';
import { useOrderPolling } from '../src/hooks/useOrderPolling.js';
import * as orderApi from '../src/services/orderApi.js';
import { RESTAURANTS } from '../src/mocks/mockData.js';

const CUSTOMER_ID = '665f1a2b3c4d5e6f7a8b9e01';

function seedOrder(status = 'CONFIRMED') {
  return {
    id: 'order-test-1',
    orderNumber: 'BW-240101-0001',
    userId: CUSTOMER_ID,
    restaurantId: RESTAURANTS[0].id,
    items: [{ foodId: 'f1', name: 'Neer Dosa', unitPrice: 6000, quantity: 2, lineTotal: 12000 }],
    deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    contactPhone: '9876543210',
    instructions: '',
    paymentMethod: 'COD',
    subtotal: 12000,
    deliveryFee: 4000,
    tax: 600,
    discount: 0,
    total: 16600,
    status,
    statusHistory: [{ status: 'PLACED', at: '2026-01-01T10:00:00.000Z', by: CUSTOMER_ID }],
    createdAt: '2026-01-01T10:00:00.000Z',
  };
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('biteway_mock_session_email', 'customer@example.com');
  localStorage.setItem('biteway_mock_orders_v1', JSON.stringify([seedOrder()]));
});

describe('Orders (F07, mock API)', () => {
  it('lists my orders newest-first with status and total', async () => {
    render(
      <MemoryRouter>
        <Orders />
      </MemoryRouter>,
    );
    expect(await screen.findByText('BW-240101-0001')).toBeInTheDocument();
    expect(screen.getByText('confirmed')).toBeInTheDocument();
    expect(screen.getByText('₹166.00')).toBeInTheDocument();
  });

  it('polls a non-terminal order and stops after it turns terminal', async () => {
    localStorage.setItem('biteway_mock_orders_v1', JSON.stringify([seedOrder('PLACED')]));
    const spy = vi.spyOn(orderApi, 'get');
    try {
      const { result } = renderHook(() => useOrderPolling('order-test-1', { intervalMs: 250 }));
      await waitFor(() => expect(result.current.order?.status).toBe('PLACED'));
      await waitFor(() => expect(spy.mock.calls.length).toBeGreaterThanOrEqual(3), { timeout: 4000 });

      const stored = JSON.parse(localStorage.getItem('biteway_mock_orders_v1'));
      stored[0].status = 'DELIVERED';
      stored[0].statusHistory.push({ status: 'DELIVERED', at: new Date().toISOString(), by: CUSTOMER_ID });
      localStorage.setItem('biteway_mock_orders_v1', JSON.stringify(stored));

      await waitFor(() => expect(result.current.order?.status).toBe('DELIVERED'), { timeout: 4000 });
      const callsAtTerminal = spy.mock.calls.length;
      await new Promise((r) => setTimeout(r, 800));
      expect(spy.mock.calls.length).toBe(callsAtTerminal);
    } finally {
      spy.mockRestore();
    }
  });
});
