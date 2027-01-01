import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorState, Loading } from '../components/common/States.jsx';
import * as restaurantApi from '../services/restaurantApi.js';
import * as foodApi from '../services/foodApi.js';
import * as orderApi from '../services/orderApi.js';
import * as adminApi from '../services/adminApi.js';
import * as uploadApi from '../services/uploadApi.js';
import SmartImage from '../components/common/SmartImage.jsx';
import { nextStatuses, prettyStatus } from '../utils/orderStatus.js';
import { formatPaise } from '../utils/money.js';
import { apiErrorText, toApiError } from '../utils/apiError.js';

const EMPTY_RESTAURANT = {
  name: '',
  description: '',
  cuisine: '',
  address: '',
  image: '',
  rating: '4.0',
  minOrderRupees: '99',
  etaMinutes: '35',
  opensAt: '',
  closesAt: '',
  isOpen: true,
};
const EMPTY_USER = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'restaurant_staff',
  restaurantId: '',
};
const EMPTY_FOOD = {
  restaurantId: '',
  name: '',
  description: '',
  category: '',
  priceRupees: '',
  image: '',
  isVeg: false,
  isAvailable: true,
};

export default function Admin() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'restaurant_staff';

  const [restaurants, setRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const [restaurantMode, setRestaurantMode] = useState('edit'); // 'edit' | 'new'
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('');
  const [rForm, setRForm] = useState(EMPTY_RESTAURANT);

  const [editingFoodId, setEditingFoodId] = useState(null);
  const [fForm, setFForm] = useState(EMPTY_FOOD);

  const [managedUsers, setManagedUsers] = useState([]);
  const [uForm, setUForm] = useState(EMPTY_USER);
  const [stats, setStats] = useState(null);
  const [activeSection, setActiveSection] = useState(null);
  const [foodsPage, setFoodsPage] = useState(1);
  const [foodsTotal, setFoodsTotal] = useState(0);
  const [foodsQuery, setFoodsQuery] = useState('');
  const [foodsRestaurantId, setFoodsRestaurantId] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [staffNotice, setStaffNotice] = useState(null);

  const populateRestaurant = useCallback((r) => {
    if (!r) return;
    setSelectedRestaurantId(r.id);
    setRestaurantMode('edit');
    setRForm({
      name: r.name,
      description: r.description || '',
      cuisine: (r.cuisine || []).join(', '),
      address: r.address || '',
      image: r.image || '',
      rating: String(r.rating ?? '4.0'),
      minOrderRupees: String(Math.round((r.minOrder || 0) / 100)),
      etaMinutes: String(r.etaMinutes ?? 35),
      opensAt: r.opensAt || '',
      closesAt: r.closesAt || '',
      isOpen: Boolean(r.isOpen),
    });
  }, []);

  const populateFood = useCallback((f) => {
    setEditingFoodId(f ? f.id : null);
    setFForm(
      f
        ? {
            restaurantId: f.restaurantId,
            name: f.name,
            description: f.description || '',
            category: f.category || '',
            priceRupees: String(Math.round(f.price) / 100),
            image: f.image || '',
            isVeg: Boolean(f.isVeg),
            isAvailable: Boolean(f.isAvailable),
          }
        : EMPTY_FOOD,
    );
  }, []);

  const load = useCallback(async () => {
    if (!user || (!isAdmin && !isStaff)) return;
    setLoading(true);
    try {
      const [resList, orderRes] = await Promise.all([
        restaurantApi.listRestaurants({ limit: 50 }),
        isAdmin
          ? orderApi.adminList({ status: statusFilter, page: ordersPage, limit: 50 })
          : orderApi.listForRestaurant(user.restaurantId, { status: statusFilter, page: ordersPage, limit: 50 }),
      ]);
      const rList = resList.data || [];
      setRestaurants(rList);
      setOrders(orderRes.data || []);
      setOrdersTotal(orderRes.total || 0);
      setError('');
      if (isAdmin) {
        try {
          const usersRes = await adminApi.listUsers({ limit: 50, page: usersPage });
          setManagedUsers(usersRes.data || []);
          setUsersTotal(usersRes.total || 0);
        } catch {
          setManagedUsers([]);
        }
      }

      const allowed = isAdmin ? rList : rList.filter((r) => r.id === user.restaurantId);
      if (allowed.length) {
        populateRestaurant(allowed.find((r) => r.id === selectedRestaurantId) || allowed[0]);
        setFForm((prev) => ({ ...prev, restaurantId: prev.restaurantId || allowed[0].id }));
        if (isAdmin) {
          setUForm((prev) => ({ ...prev, restaurantId: prev.restaurantId || allowed[0].id }));
          try {
            const statsRes = await adminApi.getStats();
            setStats(statsRes);
          } catch {
            setStats(null);
          }
        }
      }
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isAdmin, isStaff, statusFilter, usersPage, ordersPage]);

  const loadFoods = useCallback(async () => {
    if (!user || (!isAdmin && !isStaff)) return;
    try {
      const res = await foodApi.searchFoods({
        restaurantId: isStaff ? user.restaurantId : foodsRestaurantId || undefined,
        q: foodsQuery || undefined,
        page: foodsPage,
        limit: 50,
      });
      setFoods(res.data || []);
      setFoodsTotal(res.total || 0);
    } catch {
      setFoods([]);
      setFoodsTotal(0);
    }
  }, [user, isAdmin, isStaff, foodsPage, foodsQuery, foodsRestaurantId]);

  useEffect(() => {
    loadFoods();
  }, [loadFoods]);

  useEffect(() => {
    load();
  }, [load]);

  // Scroll-spy for the sub-navigation: mark the section nearest the top of
  // the viewport with aria-current (clicks set it immediately, below).
  useEffect(() => {
    if (loading || typeof IntersectionObserver === 'undefined') return undefined;
    const ids = [
      ...(isAdmin && stats ? ['admin-stats-heading'] : []),
      'admin-restaurant-heading',
      'admin-food-heading',
      ...(isAdmin ? ['admin-users-heading'] : []),
      'admin-orders-heading',
    ];
    const headings = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (headings.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: '-72px 0px -55% 0px', threshold: 0 },
    );
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [loading, isAdmin, stats]);

  const subnavLinkProps = (id) => ({
    'aria-current': activeSection === id ? 'true' : undefined,
    onClick: () => setActiveSection(id),
  });

  if (!user) return null;
  if (!isAdmin && !isStaff) {
    return (
      <main className="page">
        <h1>Admin</h1>
        <div className="state-box" role="alert">
          <h2>Staff or admin account required</h2>
          <p className="muted">
            Restaurant and food management is for staff (own restaurant only) and admins. You are signed in as a
            customer.
          </p>
        </div>
      </main>
    );
  }

  async function withBusy(fn, successMessage) {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await fn();
      setMessage(successMessage);
      await load();
      await loadFoods();
    } catch (e) {
      setError(toApiError(e).message);
    } finally {
      setBusy(false);
    }
  }

  function restaurantBody() {
    return {
      name: rForm.name,
      description: rForm.description,
      cuisine: rForm.cuisine.split(',').map((s) => s.trim()).filter(Boolean),
      address: rForm.address,
      image: rForm.image,
      rating: Number(rForm.rating),
      minOrder: Math.round(Number(rForm.minOrderRupees) * 100),
      etaMinutes: Number(rForm.etaMinutes || 35),
      ...(rForm.opensAt ? { opensAt: rForm.opensAt } : {}),
      ...(rForm.closesAt ? { closesAt: rForm.closesAt } : {}),
      isOpen: rForm.isOpen,
    };
  }

  function foodBody() {
    return {
      restaurantId: isStaff ? user.restaurantId : fForm.restaurantId,
      name: fForm.name,
      description: fForm.description,
      category: fForm.category,
      price: Math.round(Number(fForm.priceRupees) * 100),
      image: fForm.image,
      isVeg: fForm.isVeg,
      isAvailable: fForm.isAvailable,
    };
  }

  function userBody() {
    return {
      name: uForm.name,
      email: uForm.email,
      phone: uForm.phone,
      password: uForm.password,
      role: uForm.role,
      ...(uForm.role === 'restaurant_staff' ? { restaurantId: uForm.restaurantId } : {}),
    };
  }

  async function submitStaffAccount(e) {
    e.preventDefault();
    setBusy(true);
    setStaffNotice(null);
    try {
      await adminApi.createUser(userBody());
      setUForm((prev) => ({ ...EMPTY_USER, role: prev.role }));
      setStaffNotice({ kind: 'success', text: 'Staff account created.' });
      await load();
    } catch (err) {
      setStaffNotice({ kind: 'error', text: apiErrorText(err) });
    } finally {
      setBusy(false);
    }
  }

  async function removeManagedUser(u) {
    setBusy(true);
    setStaffNotice(null);
    try {
      await adminApi.deleteUser(u.id);
      setStaffNotice({ kind: 'success', text: 'Account deleted.' });
      await load();
    } catch (err) {
      setStaffNotice({ kind: 'error', text: apiErrorText(err) });
    } finally {
      setBusy(false);
    }
  }

  async function handleImageUpload(kind, e) {
    const file = e.target.files ? e.target.files[0] : null;
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await uploadApi.uploadImage(file);
      if (kind === 'restaurant') {
        setRForm((prev) => ({ ...prev, image: res.image.url }));
      } else {
        setFForm((prev) => ({ ...prev, image: res.image.url }));
      }
      setMessage('Image uploaded.');
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }

  const allowedRestaurants = isAdmin ? restaurants : restaurants.filter((r) => r.id === user.restaurantId);

  return (
    <main className="page">
      <h1>{isAdmin ? 'Admin' : 'Restaurant staff'} board</h1>
      <p className="muted">
        {isAdmin
          ? 'Manage every restaurant and food, and move any order through its states.'
          : 'You manage only your own restaurant, its food, and its orders.'}
      </p>
      <nav className="admin-subnav" aria-label="Admin sections">
        {isAdmin && stats ? (
          <a className="chip" href="#admin-stats-heading" {...subnavLinkProps('admin-stats-heading')}>
            Overview
          </a>
        ) : null}
        <a className="chip" href="#admin-restaurant-heading" {...subnavLinkProps('admin-restaurant-heading')}>
          Restaurant
        </a>
        <a className="chip" href="#admin-food-heading" {...subnavLinkProps('admin-food-heading')}>
          Foods
        </a>
        {isAdmin ? (
          <a className="chip" href="#admin-users-heading" {...subnavLinkProps('admin-users-heading')}>
            Staff accounts
          </a>
        ) : null}
        <a className="chip" href="#admin-orders-heading" {...subnavLinkProps('admin-orders-heading')}>
          Orders
        </a>
      </nav>
      {message ? (
        <p role="status" style={{ color: 'var(--leaf-dark)', fontWeight: 600 }}>
          {message}
        </p>
      ) : null}
      {error ? (
        <div role="alert">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : null}
      {loading ? <Loading label="Loading admin data…" /> : null}

      {!loading ? (
        <>
          {isAdmin && stats ? (
            <section className="panel" aria-labelledby="admin-stats-heading">
              <h2 id="admin-stats-heading" style={{ fontSize: 22 }}>
                Overview
              </h2>
              <p className="muted">All-time totals; revenue counts delivered orders only. “Today” is the current UTC day.</p>
              <div className="stats-grid">
                <div className="stat-card">
                  <p className="stat-label">Today&apos;s orders</p>
                  <p className="stat-value">{stats.today?.orders ?? 0}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Today&apos;s revenue</p>
                  <p className="stat-value money">{formatPaise(stats.today?.revenuePaise || 0)}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Total orders</p>
                  <p className="stat-value">{stats.totals?.orders ?? 0}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Delivered revenue</p>
                  <p className="stat-value money">{formatPaise(stats.totals?.revenuePaise || 0)}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Average order value</p>
                  <p className="stat-value money">{formatPaise(stats.totals?.avgOrderValuePaise || 0)}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Placed now</p>
                  <p className="stat-value">{stats.byStatus?.PLACED ?? 0}</p>
                </div>
              </div>
              {stats.topRestaurants?.length ? (
                <>
                  <h3 style={{ marginTop: 16 }}>Top restaurants by revenue</h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Restaurant</th>
                          <th>Orders</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.topRestaurants.map((t) => (
                          <tr key={t.restaurantId}>
                            <td data-label="Restaurant">{t.name}</td>
                            <td data-label="Orders">{t.orders}</td>
                            <td data-label="Revenue" className="money">{formatPaise(t.revenuePaise)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          <section className="panel" aria-labelledby="admin-restaurant-heading">
            <h2 id="admin-restaurant-heading" style={{ fontSize: 22 }}>
              {restaurantMode === 'new' ? 'New restaurant' : 'Edit restaurant'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                withBusy(
                  () => (restaurantMode === 'new' ? restaurantApi.create(restaurantBody()) : restaurantApi.update(selectedRestaurantId, restaurantBody())),
                  restaurantMode === 'new' ? 'Restaurant created.' : 'Restaurant saved.',
                );
              }}
            >
              {isAdmin ? (
                <div className="field">
                  <label htmlFor="admin-restaurant-select">Restaurant</label>
                  <select
                    id="admin-restaurant-select"
                    value={restaurantMode === 'new' ? '__new__' : selectedRestaurantId}
                    onChange={(e) => {
                      if (e.target.value === '__new__') {
                        setRestaurantMode('new');
                        setRForm(EMPTY_RESTAURANT);
                      } else {
                        const r = restaurants.find((x) => x.id === e.target.value);
                        if (r) populateRestaurant(r);
                      }
                    }}
                  >
                    <option value="__new__">+ New restaurant</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="field">
                <label htmlFor="restaurant-name">Restaurant name</label>
                <input id="restaurant-name" value={rForm.name} onChange={(e) => setRForm({ ...rForm, name: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="restaurant-cuisine">Cuisines (comma separated)</label>
                <input id="restaurant-cuisine" value={rForm.cuisine} onChange={(e) => setRForm({ ...rForm, cuisine: e.target.value })} placeholder="South Indian, Seafood" />
              </div>
              <div className="field">
                <label htmlFor="restaurant-address">Address</label>
                <input id="restaurant-address" value={rForm.address} onChange={(e) => setRForm({ ...rForm, address: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-description">Description</label>
                <textarea id="restaurant-description" value={rForm.description} onChange={(e) => setRForm({ ...rForm, description: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-image">Image URL</label>
                <input id="restaurant-image" value={rForm.image} onChange={(e) => setRForm({ ...rForm, image: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-image-upload">Upload restaurant image</label>
                <input
                  id="restaurant-image-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleImageUpload('restaurant', e)}
                />
                {rForm.image ? (
                  <SmartImage
                    src={rForm.image}
                    alt={rForm.name}
                    style={{ width: 160, height: 100, objectFit: 'cover', borderRadius: 8, marginTop: 8 }}
                  />
                ) : null}
              </div>
              <div className="field">
                <label htmlFor="restaurant-rating">Rating</label>
                <input id="restaurant-rating" type="number" step="0.1" min="0" max="5" value={rForm.rating} onChange={(e) => setRForm({ ...rForm, rating: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-minorder">Minimum order (₹)</label>
                <input id="restaurant-minorder" type="number" min="0" step="1" value={rForm.minOrderRupees} onChange={(e) => setRForm({ ...rForm, minOrderRupees: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-eta">Delivery time (minutes)</label>
                <input id="restaurant-eta" type="number" min="5" max="180" step="1" value={rForm.etaMinutes} onChange={(e) => setRForm({ ...rForm, etaMinutes: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-opens">Opens at</label>
                <input id="restaurant-opens" type="time" value={rForm.opensAt} onChange={(e) => setRForm({ ...rForm, opensAt: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="restaurant-closes">Closes at</label>
                <input id="restaurant-closes" type="time" value={rForm.closesAt} onChange={(e) => setRForm({ ...rForm, closesAt: e.target.value })} />
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                <input type="checkbox" checked={rForm.isOpen} onChange={(e) => setRForm({ ...rForm, isOpen: e.target.checked })} />
                <span>Open for orders</span>
              </label>
              <button type="submit" className="button" disabled={busy}>
                {restaurantMode === 'new' ? 'Create restaurant' : 'Save restaurant'}
              </button>
            </form>
          </section>

          <section className="panel" aria-labelledby="admin-food-heading">
            <h2 id="admin-food-heading" style={{ fontSize: 22 }}>
              {editingFoodId ? 'Edit food' : 'Add food'}
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                withBusy(
                  () => (editingFoodId ? foodApi.update(editingFoodId, foodBody()) : foodApi.create(foodBody())),
                  editingFoodId ? 'Food saved.' : 'Food added.',
                );
              }}
            >
              {isAdmin ? (
                <div className="field">
                  <label htmlFor="food-restaurant">Restaurant</label>
                  <select id="food-restaurant" value={fForm.restaurantId} onChange={(e) => setFForm({ ...fForm, restaurantId: e.target.value })} required>
                    <option value="">Choose restaurant</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="field">
                <label htmlFor="food-name">Food name</label>
                <input id="food-name" value={fForm.name} onChange={(e) => setFForm({ ...fForm, name: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="food-category">Category</label>
                <input id="food-category" value={fForm.category} onChange={(e) => setFForm({ ...fForm, category: e.target.value })} placeholder="Biryani" />
              </div>
              <div className="field">
                <label htmlFor="food-price">Price (₹)</label>
                <input id="food-price" type="number" min="0" step="1" value={fForm.priceRupees} onChange={(e) => setFForm({ ...fForm, priceRupees: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="food-description">Description</label>
                <textarea id="food-description" value={fForm.description} onChange={(e) => setFForm({ ...fForm, description: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="food-image">Image URL</label>
                <input id="food-image" value={fForm.image} onChange={(e) => setFForm({ ...fForm, image: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="food-image-upload">Upload food image</label>
                <input
                  id="food-image-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleImageUpload('food', e)}
                />
                {fForm.image ? (
                  <SmartImage
                    src={fForm.image}
                    alt={fForm.name}
                    style={{ width: 160, height: 100, objectFit: 'cover', borderRadius: 8, marginTop: 8 }}
                  />
                ) : null}
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input type="checkbox" checked={fForm.isVeg} onChange={(e) => setFForm({ ...fForm, isVeg: e.target.checked })} />
                <span>Vegetarian</span>
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                <input type="checkbox" checked={fForm.isAvailable} onChange={(e) => setFForm({ ...fForm, isAvailable: e.target.checked })} />
                <span>Available</span>
              </label>
              <button type="submit" className="button" disabled={busy}>
                {editingFoodId ? 'Save food' : 'Add food'}
              </button>
              {editingFoodId ? (
                <button type="button" className="button secondary" style={{ marginLeft: 8 }} onClick={() => populateFood(null)}>
                  Cancel edit
                </button>
              ) : null}
            </form>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 20, alignItems: 'end' }}>
              <div className="field" style={{ marginBottom: 0, flex: '1 1 220px' }}>
                <label htmlFor="foods-search">Search foods</label>
                <input
                  id="foods-search"
                  value={foodsQuery}
                  onChange={(e) => {
                    setFoodsQuery(e.target.value);
                    setFoodsPage(1);
                  }}
                  placeholder="Name or description"
                />
              </div>
              {isAdmin ? (
                <div className="field" style={{ marginBottom: 0, flex: '1 1 200px' }}>
                  <label htmlFor="foods-restaurant-filter">Filter foods by restaurant</label>
                  <select
                    id="foods-restaurant-filter"
                    value={foodsRestaurantId}
                    onChange={(e) => {
                      setFoodsRestaurantId(e.target.value);
                      setFoodsPage(1);
                    }}
                  >
                    <option value="">All restaurants</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="muted" style={{ marginBottom: 0 }}>
                  {restaurants.find((r) => r.id === user.restaurantId)?.name || ''}
                </p>
              )}
            </div>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Food</th>
                    <th>Price</th>
                    <th>Type</th>
                    <th>Available</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {foods.map((f) => (
                    <tr key={f.id}>
                      <td data-label="Food">
                        <strong>{f.name}</strong>
                        {isAdmin ? <span className="card-meta" style={{ display: 'block' }}>{restaurants.find((r) => r.id === f.restaurantId)?.name || ''}</span> : null}
                      </td>
                      <td data-label="Price" className="money">{formatPaise(f.price)}</td>
                      <td data-label="Type">{f.isVeg ? 'Veg' : 'Non-veg'}</td>
                      <td data-label="Available">{f.isAvailable ? 'Yes' : 'No'}</td>
                      <td data-label="Actions">
                        <button type="button" className="button secondary small" aria-label={`Edit ${f.name}`} onClick={() => populateFood(f)}>
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="button danger small"
                          aria-label={`Delete ${f.name}`}
                          disabled={!f.isAvailable || busy}
                          onClick={() => withBusy(() => foodApi.remove(f.id), `${f.name} marked unavailable.`)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="pagination-bar">
                <button
                  type="button"
                  className="button secondary small"
                  disabled={busy || foodsPage <= 1}
                  onClick={() => setFoodsPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="page-label">
                  Page {foodsPage} of {Math.max(1, Math.ceil(foodsTotal / 50))}
                </span>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={busy || foodsPage * 50 >= foodsTotal}
                  onClick={() => setFoodsPage((p) => p + 1)}
                >
                  Next
                </button>
                <span className="muted pagination-showing">Showing {foods.length} of {foodsTotal} foods</span>
              </div>
              {foods.length === 0 ? (
                <p className="muted">
                  {foodsQuery || foodsRestaurantId
                    ? 'No foods match your filters.'
                    : 'No food items yet. Add the first one above.'}
                </p>
              ) : null}
            </div>
          </section>

          {isAdmin ? (
            <section className="panel" aria-labelledby="admin-users-heading">
              <h2 id="admin-users-heading" style={{ fontSize: 22 }}>
                Staff accounts
              </h2>
              <p className="muted">
                Create staff (one restaurant) or admin logins here — no script or database access needed. Staff sign
                in with the same Log in page and can only manage their restaurant.
              </p>
              {staffNotice ? (
                <p
                  role={staffNotice.kind === 'error' ? 'alert' : 'status'}
                  className={staffNotice.kind === 'error' ? 'field-error' : undefined}
                  style={staffNotice.kind === 'success' ? { color: 'var(--leaf-dark)', fontWeight: 600 } : undefined}
                >
                  {staffNotice.text}
                </p>
              ) : null}
              <form onSubmit={submitStaffAccount}>
                <div className="field">
                  <label htmlFor="staff-name">Full name</label>
                  <input id="staff-name" value={uForm.name} onChange={(e) => setUForm({ ...uForm, name: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="staff-email">Staff email</label>
                  <input id="staff-email" type="email" value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="staff-phone">Staff phone</label>
                  <input id="staff-phone" type="tel" value={uForm.phone} onChange={(e) => setUForm({ ...uForm, phone: e.target.value })} required />
                </div>
                <div className="field">
                  <label htmlFor="staff-password">Staff password</label>
                  <input
                    id="staff-password"
                    type="password"
                    autoComplete="new-password"
                    value={uForm.password}
                    onChange={(e) => setUForm({ ...uForm, password: e.target.value })}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="staff-role">Account role</label>
                  <select id="staff-role" value={uForm.role} onChange={(e) => setUForm({ ...uForm, role: e.target.value })}>
                    <option value="restaurant_staff">Restaurant staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {uForm.role === 'restaurant_staff' ? (
                  <div className="field">
                    <label htmlFor="staff-restaurant">Staff restaurant</label>
                    <select
                      id="staff-restaurant"
                      value={uForm.restaurantId}
                      onChange={(e) => setUForm({ ...uForm, restaurantId: e.target.value })}
                      required
                    >
                      <option value="">Choose restaurant</option>
                      {restaurants.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
                <button type="submit" className="button" disabled={busy}>
                  Create account
                </button>
              </form>

              <div className="table-wrap" style={{ marginTop: 20 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Restaurant</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {managedUsers.map((u) => (
                      <tr key={u.id}>
                        <td data-label="Name">{u.name}</td>
                        <td data-label="Email">{u.email}</td>
                        <td data-label="Role">{u.role === 'admin' ? 'Admin' : 'Restaurant staff'}</td>
                        <td data-label="Restaurant">{u.restaurantId ? restaurants.find((r) => r.id === u.restaurantId)?.name || '' : '—'}</td>
                        <td data-label="Actions">
                          <button
                            type="button"
                            className="button danger small"
                            aria-label={`Delete ${u.email}`}
                            disabled={busy || u.id === user.id}
                            onClick={() => removeManagedUser(u)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="pagination-bar">
                  <button
                    type="button"
                    className="button secondary small"
                    disabled={busy || usersPage <= 1}
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span className="page-label">
                    Page {usersPage} of {Math.max(1, Math.ceil(usersTotal / 50))}
                  </span>
                  <button
                    type="button"
                    className="button secondary small"
                    disabled={busy || usersPage * 50 >= usersTotal}
                    onClick={() => setUsersPage((p) => p + 1)}
                  >
                    Next
                  </button>
                  <span className="muted pagination-showing">Showing {managedUsers.length} of {usersTotal} accounts</span>
                </div>
                {managedUsers.length === 0 ? <p className="muted">No staff or admin accounts yet besides yours.</p> : null}
              </div>
            </section>
          ) : null}

          <section className="panel" aria-labelledby="admin-orders-heading">
            <h2 id="admin-orders-heading" style={{ fontSize: 22 }}>
              Orders board
            </h2>
            <div className="field" style={{ maxWidth: 260 }}>
              <label htmlFor="orders-status-filter">Status filter</label>
              <select
                id="orders-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setOrdersPage(1);
                }}
              >
                <option value="">All statuses</option>
                {['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'].map((s) => (
                  <option key={s} value={s}>
                    {prettyStatus(s)}
                  </option>
                ))}
              </select>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td data-label="Order">
                        <strong>{o.orderNumber}</strong>
                        <span className="card-meta" style={{ display: 'block' }}>
                          {new Date(o.createdAt).toLocaleString('en-IN')}
                        </span>
                      </td>
                      <td data-label="Items">{(o.items || []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}</td>
                      <td data-label="Total" className="money">{formatPaise(o.total)}</td>
                      <td data-label="Status">
                        <label className="muted" htmlFor={`status-${o.id}`} style={{ display: 'block', fontSize: 13 }}>
                          Move to
                        </label>
                        <select
                          id={`status-${o.id}`}
                          value={o.status}
                          disabled={busy}
                          onChange={(e) => {
                            const next = e.target.value;
                            if (next !== o.status) {
                              withBusy(() => orderApi.updateStatus(o.id, { status: next }), `${o.orderNumber} is now ${prettyStatus(next)}.`);
                            }
                          }}
                        >
                          <option value={o.status}>{prettyStatus(o.status)}</option>
                          {nextStatuses(o.status, user.role)
                            .filter((s) => s !== o.status)
                            .map((s) => (
                              <option key={s} value={s}>
                                {prettyStatus(s)}
                              </option>
                            ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="pagination-bar">
                <button
                  type="button"
                  className="button secondary small"
                  disabled={busy || ordersPage <= 1}
                  onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="page-label">
                  Page {ordersPage} of {Math.max(1, Math.ceil(ordersTotal / 50))}
                </span>
                <button
                  type="button"
                  className="button secondary small"
                  disabled={busy || ordersPage * 50 >= ordersTotal}
                  onClick={() => setOrdersPage((p) => p + 1)}
                >
                  Next
                </button>
                <span className="muted pagination-showing">Showing {orders.length} of {ordersTotal} orders</span>
              </div>
              {orders.length === 0 ? <p className="muted">No orders {statusFilter ? `with status ${prettyStatus(statusFilter)}` : 'yet'}.</p> : null}
            </div>
            <p className="muted" style={{ marginTop: 10 }}>
              Allowed restaurant scopes: {allowedRestaurants.map((r) => r.name).join(', ') || 'none'}.
            </p>
          </section>
        </>
      ) : null}
    </main>
  );
}
