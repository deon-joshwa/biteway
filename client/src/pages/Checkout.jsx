import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { EmptyState } from '../components/common/States.jsx';
import * as orderApi from '../services/orderApi.js';
import { getRestaurant } from '../services/restaurantApi.js';
import { checkoutSchema, schemaErrors } from '../utils/validators.js';
import { formatPaise } from '../utils/money.js';
import { toApiError } from '../utils/apiError.js';

export const ORDER_ERROR_MESSAGES = {
  CART_EMPTY: 'Your cart is empty. Add a dish before checkout.',
  CART_TOO_LARGE: 'Too many different dishes (max 30). Remove a line and try again.',
  FOOD_NOT_FOUND: 'A dish in your cart no longer exists. Remove it and try again.',
  MIXED_RESTAURANTS: 'All dishes must come from one restaurant. Clear the cart to switch kitchens.',
  RESTAURANT_CLOSED: 'This restaurant is closed right now.',
  ITEM_UNAVAILABLE: 'A dish is no longer available.',
  INVALID_QUANTITY: 'Quantities must be between 1 and 10.',
  BELOW_MINIMUM_ORDER: 'Your subtotal is below this restaurant’s minimum order.',
  VALIDATION_ERROR: 'Check the delivery address and phone number.',
  PRICE_CHANGED: 'The total changed since you saw it. Confirm the new total below.',
  UNAUTHENTICATED: 'Please log in to place an order.',
};

function messageFor(err) {
  const apiErr = toApiError(err);
  return ORDER_ERROR_MESSAGES[apiErr.code] || apiErr.message;
}

export default function Checkout() {
  const { user } = useAuth();
  const cart = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [phone, setPhone] = useState(user?.phone || '');
  const [instructions, setInstructions] = useState('');
  const [addressMode, setAddressMode] = useState(user?.addresses?.[0] ? 'saved' : 'new');
  const [selectedAddressId, setSelectedAddressId] = useState(user?.addresses?.[0]?.id || '');
  const [newAddress, setNewAddress] = useState({ line: '', city: '', pincode: '' });
  const [errors, setErrors] = useState({});
  const [placeError, setPlaceError] = useState('');
  const [priceChangedTo, setPriceChangedTo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const userDefaultsApplied = useRef(false);

  // Auth loads async: once the user arrives, default phone + first saved address.
  useEffect(() => {
    if (user && !userDefaultsApplied.current) {
      userDefaultsApplied.current = true;
      setPhone((prev) => prev || user.phone || '');
      if (user.addresses?.length) {
        setAddressMode('saved');
        setSelectedAddressId(user.addresses[0].id);
      }
    }
  }, [user]);

  const cartSignature = useMemo(
    () => cart.items.map((i) => `${i.foodId}:${i.quantity}`).join(','),
    [cart.items],
  );
  const quoteBody = useCallback(
    () => ({
      restaurantId: cart.restaurantId,
      items: cart.items.map((i) => ({ foodId: i.foodId, quantity: i.quantity })),
    }),
    [cart.items, cart.restaurantId],
  );

  useEffect(() => {
    if (!cart.restaurantId) return undefined;
    let cancelled = false;
    getRestaurant(cart.restaurantId)
      .then((res) => {
        if (!cancelled) setRestaurant(res.restaurant);
      })
      .catch(() => {
        if (!cancelled) setRestaurant(null);
      });
    return () => {
      cancelled = true;
    };
  }, [cart.restaurantId]);

  useEffect(() => {
    if (cart.items.length === 0) {
      setQuote(null);
      setQuoteLoading(false);
      return undefined;
    }
    let cancelled = false;
    setQuoteLoading(true);
    (async () => {
      try {
        const res = await orderApi.quote(quoteBody());
        if (!cancelled) {
          setQuote(res);
          setQuoteError(null);
          setPriceChangedTo(null);
        }
      } catch (e) {
        if (!cancelled) {
          setQuote(null);
          setQuoteError(e);
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // cartSignature captures every quantity/id change without refetch loops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartSignature]);

  if (placedOrder) {
    return (
      <main className="page">
        <div className="state-box" role="status">
          <h1 style={{ fontSize: 32 }}>Order placed</h1>
          <p>
            Order <strong>{placedOrder.orderNumber}</strong> is confirmed. Pay{' '}
            <span className="money">{formatPaise(placedOrder.total)}</span> in cash on delivery.
          </p>
          <p className="muted">
            {restaurant?.name || cart.restaurantName || 'The restaurant'} received your order. Track it any time
            under Orders.
          </p>
          <Link className="button" to="/orders">
            View my orders
          </Link>
        </div>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="page">
        <h1>Checkout</h1>
        <EmptyState title="Your cart is empty">
          <p className="muted">Browse restaurants to add dishes, then come back to checkout.</p>
          <Link className="button" to="/restaurants">
            Browse restaurants
          </Link>
        </EmptyState>
      </main>
    );
  }

  const savedAddresses = user?.addresses || [];
  const deliveryAddress =
    addressMode === 'saved'
      ? savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0]
      : newAddress;

  async function placeOrder() {
    setPlaceError('');
    const parsed = checkoutSchema.safeParse({ phone, instructions });
    const nextErrors = parsed.success ? {} : schemaErrors(parsed.error);
    const addr = deliveryAddress || {};
    if (!addr.line || String(addr.line).trim().length < 8) nextErrors.line = 'Enter the full address line';
    if (!addr.city || String(addr.city).trim().length < 2) nextErrors.city = 'Enter the city';
    if (!/^\d{6}$/.test(String(addr.pincode || ''))) nextErrors.pincode = 'Enter a 6-digit pincode';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const expectedTotal = priceChangedTo ?? quote?.total;
    if (expectedTotal == null) {
      setPlaceError('Wait for the price quote to load, then place the order.');
      return;
    }
    setBusy(true);
    try {
      const res = await orderApi.place({
        restaurantId: cart.restaurantId,
        items: cart.items.map((i) => ({ foodId: i.foodId, quantity: i.quantity })),
        deliveryAddress: { line: addr.line, city: addr.city, pincode: addr.pincode },
        contactPhone: phone.trim(),
        instructions: instructions.trim() || undefined,
        expectedTotal,
      });
      setPlacedOrder(res.order);
      cart.clearCart();
    } catch (e) {
      const apiErr = toApiError(e);
      if (apiErr.code === 'PRICE_CHANGED' && apiErr.details && typeof apiErr.details.newTotal === 'number') {
        setPriceChangedTo(apiErr.details.newTotal);
        setPlaceError(messageFor(apiErr));
        // Refresh the quote so the breakdown matches the new total.
        try {
          setQuote(await orderApi.quote(quoteBody()));
        } catch {
          /* keep the PRICE_CHANGED message visible */
        }
      } else {
        setPlaceError(messageFor(apiErr));
        if (apiErr.code === 'BELOW_MINIMUM_ORDER' || apiErr.code === 'ITEM_UNAVAILABLE') {
          setQuoteError(apiErr);
          setQuote(null);
        }
      }
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (key, id) =>
    errors[key] ? (
      <p className="field-error" id={`${id}-error`}>
        {errors[key]}
      </p>
    ) : null;

  return (
    <main className="page">
      <h1>Checkout</h1>
      <p className="muted">
        From <strong>{restaurant?.name || cart.restaurantName}</strong> — cash on delivery only. The server
        recalculates every price; the bill below is its quote.
      </p>

      <div className="two-col">
        <div>
          <section className="panel" aria-labelledby="checkout-address-heading">
            <h2 id="checkout-address-heading" style={{ fontSize: 22 }}>
              Delivery address
            </h2>
            {savedAddresses.length > 0 ? (
              <>
                <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                  <input
                    type="radio"
                    name="address-mode"
                    checked={addressMode === 'saved'}
                    onChange={() => setAddressMode('saved')}
                  />
                  <span>Use a saved address</span>
                </label>
                {addressMode === 'saved' ? (
                  <div className="field">
                    <label htmlFor="checkout-saved-address">Saved address</label>
                    <select
                      id="checkout-saved-address"
                      value={selectedAddressId || savedAddresses[0].id}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                    >
                      {savedAddresses.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label} — {a.line}, {a.city} ({a.pincode})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </>
            ) : null}
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
              <input
                type="radio"
                name="address-mode"
                checked={addressMode === 'new'}
                onChange={() => setAddressMode('new')}
              />
              <span>Enter a new address</span>
            </label>
            {addressMode === 'new' ? (
              <>
                <div className="field">
                  <label htmlFor="checkout-line">Address line</label>
                  <input
                    id="checkout-line"
                    value={newAddress.line}
                    aria-describedby={errors.line ? 'checkout-line-error' : undefined}
                    aria-invalid={Boolean(errors.line)}
                    onChange={(e) => setNewAddress({ ...newAddress, line: e.target.value })}
                  />
                  {fieldError('line', 'checkout-line')}
                </div>
                <div className="field">
                  <label htmlFor="checkout-city">City</label>
                  <input
                    id="checkout-city"
                    value={newAddress.city}
                    aria-describedby={errors.city ? 'checkout-city-error' : undefined}
                    aria-invalid={Boolean(errors.city)}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  />
                  {fieldError('city', 'checkout-city')}
                </div>
                <div className="field">
                  <label htmlFor="checkout-pincode">Pincode</label>
                  <input
                    id="checkout-pincode"
                    inputMode="numeric"
                    value={newAddress.pincode}
                    aria-describedby={errors.pincode ? 'checkout-pincode-error' : undefined}
                    aria-invalid={Boolean(errors.pincode)}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                  />
                  {fieldError('pincode', 'checkout-pincode')}
                </div>
              </>
            ) : null}
          </section>

          <section className="panel" aria-labelledby="checkout-contact-heading">
            <h2 id="checkout-contact-heading" style={{ fontSize: 22 }}>
              Contact and instructions
            </h2>
            <div className="field">
              <label htmlFor="checkout-phone">Phone</label>
              <input
                id="checkout-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                aria-describedby={errors.phone ? 'checkout-phone-error' : undefined}
                aria-invalid={Boolean(errors.phone)}
                onChange={(e) => setPhone(e.target.value)}
              />
              {fieldError('phone', 'checkout-phone')}
            </div>
            <div className="field">
              <label htmlFor="checkout-instructions">Delivery instructions (optional)</label>
              <textarea
                id="checkout-instructions"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Ring the bell twice…"
              />
              {fieldError('instructions', 'checkout-instructions')}
            </div>
          </section>
        </div>

        <aside className="panel" aria-label="Bill">
          <h2 style={{ fontSize: 22 }}>Bill</h2>
          {cart.items.map((i) => (
            <div className="summary-row" key={i.foodId}>
              <span>
                {i.name} × {i.quantity}
              </span>
              <span className="money">{formatPaise(i.price * i.quantity)}</span>
            </div>
          ))}

          {quoteLoading ? <p className="muted">Getting the server quote…</p> : null}
          {quoteError && !quote ? (
            <div role="alert">
              <p className="field-error">{messageFor(quoteError)}</p>
              {quoteError.code === 'ITEM_UNAVAILABLE' && Array.isArray(quoteError.details) ? (
                <p className="muted">Unavailable: {quoteError.details.join(', ')}</p>
              ) : null}
              <Link to="/cart">Back to cart</Link>
            </div>
          ) : null}
          {quote ? (
            <>
              <div className="summary-row">
                <span>Subtotal</span>
                <span className="money">{formatPaise(quote.subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Delivery fee</span>
                <span className="money">{quote.deliveryFee === 0 ? 'Free' : formatPaise(quote.deliveryFee)}</span>
              </div>
              <div className="summary-row">
                <span>Tax (5%)</span>
                <span className="money">{formatPaise(quote.tax)}</span>
              </div>
              <div className="summary-row total">
                <span>To pay on delivery</span>
                <span className="money">{formatPaise(priceChangedTo ?? quote.total)}</span>
              </div>
            </>
          ) : null}

          {placeError ? (
            <p className="field-error" role="alert">
              {placeError}
            </p>
          ) : null}
          <button
            type="button"
            className="button"
            style={{ width: '100%', marginTop: 12 }}
            disabled={busy || quoteLoading || Boolean(quoteError && !quote)}
            onClick={placeOrder}
          >
            {busy ? 'Placing order…' : priceChangedTo ? `Confirm new total ${formatPaise(priceChangedTo)}` : 'Place order'}
          </button>
          <p className="muted" style={{ marginTop: 10, marginBottom: 0 }}>
            Payment: Cash on delivery. If the price changed since this quote, nothing is saved until you confirm the
            new total.
          </p>
        </aside>
      </div>
    </main>
  );
}
