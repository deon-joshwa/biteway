import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/common/Modal.jsx';
import { ErrorState, Loading } from '../components/common/States.jsx';
import * as restaurantApi from '../services/restaurantApi.js';
import * as foodApi from '../services/foodApi.js';
import * as orderApi from '../services/orderApi.js';
import * as adminApi from '../services/adminApi.js';
import * as uploadApi from '../services/uploadApi.js';
import { useCart } from '../context/CartContext.jsx';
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
  const { reorderFrom } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'restaurant_staff';
  const tabSegment = location.pathname.split('/')[2] || '';
  const activeTab = ['overview', 'restaurants', 'foods', 'staff', 'orders', 'coupons'].includes(tabSegment)
    ? tabSegment
    : isAdmin
      ? 'overview'
      : 'restaurants';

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
  const [restaurantModalOpen, setRestaurantModalOpen] = useState(false);
  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [orderRestaurantId, setOrderRestaurantId] = useState('');
  const [orderQuery, setOrderQuery] = useState('');
  const [foodsPage, setFoodsPage] = useState(1);
  const [foodsTotal, setFoodsTotal] = useState(0);
  const [foodsQuery, setFoodsQuery] = useState('');
  const [foodsRestaurantId, setFoodsRestaurantId] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersTotal, setUsersTotal] = useState(0);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotal, setOrdersTotal] = useState(0);
const [staffNotice, setStaffNotice] = useState(null);
  const [restaurantNotice, setRestaurantNotice] = useState(null);
  const [foodNotice, setFoodNotice] = useState(null);
  const [couponNotice, setCouponNotice] = useState(null);
  const [staffModalMode, setStaffModalMode] = useState('create'); // 'create' | 'edit'
  const [editingUserId, setEditingUserId] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [couponsPage, setCouponsPage] = useState(1);
  const [couponsTotal, setCouponsTotal] = useState(0);
  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [cForm, setCForm] = useState({ code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true });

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

  const loadCoupons = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await adminApi.listCoupons({ page: couponsPage, limit: 50 });
      setCoupons(res.data || []);
      setCouponsTotal(res.total || 0);
    } catch {
      setCoupons([]);
      setCouponsTotal(0);
    }
  }, [isAdmin, couponsPage]);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const populateCoupon = useCallback((c) => {
    setEditingCouponId(c ? c.id : null);
    setCForm(
      c
        ? {
            code: c.code,
            description: c.description || '',
            discountType: c.discountType,
            discountValue: String(c.discountValue),
            maxDiscountPaise: String(c.maxDiscountPaise ?? ''),
            minimumOrderPaise: String(c.minimumOrderPaise ?? 0),
            expiresAt: c.expiresAt ? c.expiresAt.split('T')[0] : '',
            restaurantId: c.restaurantId || '',
            isActive: c.isActive,
          }
        : { code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true },
    );
  }, []);

  function couponBody() {
    return {
      code: cForm.code.trim().toUpperCase(),
      description: cForm.description,
      discountType: cForm.discountType,
      discountValue: Number(cForm.discountValue),
      maxDiscountPaise: cForm.maxDiscountPaise ? Number(cForm.maxDiscountPaise) : null,
      minimumOrderPaise: Number(cForm.minimumOrderPaise || 0),
      expiresAt: cForm.expiresAt ? new Date(cForm.expiresAt).toISOString() : null,
      restaurantId: isAdmin ? (cForm.restaurantId || null) : user.restaurantId,
      isActive: cForm.isActive,
    };
  }

  async function submitCoupon(e) {
    e.preventDefault();
    setBusy(true);
    setMessage('');
    setCouponNotice(null);
    try {
      await (editingCouponId ? adminApi.updateCoupon(editingCouponId, couponBody()) : adminApi.createCoupon(couponBody()));
      setMessage(editingCouponId ? 'Coupon updated.' : 'Coupon created.');
      setCouponModalOpen(false);
      setEditingCouponId(null);
      setCForm({ code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true });
      await loadCoupons();
    } catch (err) {
      const e = toApiError(err);
      setCouponNotice({ kind: 'error', text: e.message, details: e.details });
    } finally {
      setBusy(false);
    }
  }

  async function removeCoupon(c) {
    setBusy(true);
    try {
      await adminApi.deleteCoupon(c.id);
      setMessage('Coupon deleted.');
      await loadCoupons();
    } catch (err) {
      const e = toApiError(err);
      setCouponNotice({ kind: 'error', text: e.message, details: e.details });
    } finally {
      setBusy(false);
    }
  }

  async function toggleCouponStatus(c) {
    await withBusy(
      () => adminApi.updateCoupon(c.id, { isActive: !c.isActive }),
      c.isActive ? 'Coupon deactivated.' : 'Coupon activated.',
      setCouponNotice,
    );
  }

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

const populateUser = useCallback((u) => {
    setUForm({
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      restaurantId: u.restaurantId || '',
      password: '',
    });
    setEditingUserId(u.id);
    setStaffModalMode('edit');
    setStaffModalOpen(true);
  }, []);

  const load = useCallback(async () => {
    if (!user || (!isAdmin && !isStaff)) return;
    setLoading(true);
    try {
      const [resList, orderRes] = await Promise.all([
        restaurantApi.listRestaurants({ limit: 50 }),
        isAdmin
          ? orderApi.adminList({
              status: statusFilter,
              restaurantId: orderRestaurantId || undefined,
              q: orderQuery || undefined,
              page: ordersPage,
              limit: 50,
            })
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
  }, [user, isAdmin, isStaff, statusFilter, usersPage, ordersPage, orderRestaurantId, orderQuery]);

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

  // Keep the URL in sync with the visible tab: bare /admin (or a tab the
  // role cannot see) redirects to the role's default sub-route.
  useEffect(() => {
    if (!user || (!isAdmin && !isStaff)) return;
    const allowed = isAdmin
      ? ['overview', 'restaurants', 'foods', 'staff', 'orders', 'coupons']
      : ['restaurants', 'foods', 'orders'];
    if (!allowed.includes(tabSegment)) {
      navigate(`/admin/${isAdmin ? 'overview' : 'restaurants'}`, { replace: true });
    }
  }, [user, isAdmin, isStaff, tabSegment, navigate]);

  // Close any open modal when switching tabs (sections unmount).
  useEffect(() => {
    setRestaurantModalOpen(false);
    setFoodModalOpen(false);
    setStaffModalOpen(false);
  }, [location.pathname]);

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

  async function withBusy(fn, successMessage, noticeSetter) {
    setBusy(true);
    setMessage('');
    setError('');
    if (noticeSetter) noticeSetter(null);
    try {
      await fn();
      setMessage(successMessage);
      setRestaurantModalOpen(false);
      setFoodModalOpen(false);
      setStaffModalOpen(false);
      setCouponModalOpen(false);
      await load();
      await loadFoods();
      await loadCoupons();
    } catch (e) {
      const err = toApiError(e);
      if (noticeSetter) {
        noticeSetter({ kind: 'error', text: err.message, details: err.details });
      } else {
        setError(err.message);
      }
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
      const body = userBody();
      if (staffModalMode === 'edit') {
        await adminApi.updateUser(editingUserId, body);
        setStaffNotice({ kind: 'success', text: 'Staff account updated.' });
      } else {
        await adminApi.createUser(userBody());
        setStaffNotice({ kind: 'success', text: 'Staff account created.' });
      }
      setUForm(EMPTY_USER);
      setStaffModalOpen(false);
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

  function toggleFoodAvailability(f) {
    return withBusy(
      () =>
        foodApi.update(f.id, {
          restaurantId: f.restaurantId,
          name: f.name,
          description: f.description || '',
          category: f.category || '',
          price: f.price,
          image: f.image || '',
          isVeg: Boolean(f.isVeg),
          isAvailable: !f.isAvailable,
        }),
      `${f.name} marked ${f.isAvailable ? 'unavailable' : 'available'}.`,
    );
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

  async function handleFetchImage(kind, url) {
    if (!url) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await uploadApi.fetchImageFromUrl(url);
      if (kind === 'restaurant') {
        setRForm((prev) => ({ ...prev, image: res.image.url }));
      } else {
        setFForm((prev) => ({ ...prev, image: res.image.url }));
      }
      setMessage('Image fetched and uploaded.');
    } catch (err) {
      setError(apiErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <h1>{isAdmin ? 'Admin' : 'Restaurant staff'} board</h1>
      <p className="muted">
        {isAdmin
          ? 'Manage every restaurant and food, and move any order through its states.'
          : 'You manage only your own restaurant, its food, and its orders.'}
      </p>
      <div className="admin-shell">
        <nav className="admin-tabs" aria-label="Admin sections">
          {isAdmin ? (
            <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/overview">
              Overview
            </NavLink>
          ) : null}
          <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/restaurants">
            Restaurants
          </NavLink>
          <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/foods">
            Foods
          </NavLink>
          {isAdmin ? (
            <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/coupons">
              Coupons
            </NavLink>
          ) : null}
          {isAdmin ? (
            <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/staff">
              Staff
            </NavLink>
          ) : null}
          <NavLink className={({ isActive }) => `admin-tab${isActive ? ' active' : ''}`} to="/admin/orders">
            Orders
          </NavLink>
        </nav>
        <div className="admin-main">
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
          {activeTab === 'overview' && isAdmin && stats ? (
            <section className="panel" aria-labelledby="admin-stats-heading">
              <h2 id="admin-stats-heading" style={{ fontSize: 22 }}>
                Overview
              </h2>
              <p className="muted">All-time totals; revenue counts delivered orders only. “Today” is the current day in India (IST).</p>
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
                  <p className="stat-label">Active orders</p>
                  <p className="stat-value">
                    {(stats.byStatus?.PLACED ?? 0) +
                      (stats.byStatus?.CONFIRMED ?? 0) +
                      (stats.byStatus?.PREPARING ?? 0) +
                      (stats.byStatus?.OUT_FOR_DELIVERY ?? 0)}
                  </p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Restaurants</p>
                  <p className="stat-value">{restaurants.length}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Menu items</p>
                  <p className="stat-value">{foodsTotal}</p>
                </div>
                <div className="stat-card">
                  <p className="stat-label">Cancelled</p>
                  <p className="stat-value">{stats.byStatus?.CANCELLED ?? 0}</p>
                </div>
              </div>
              {stats.topRestaurants?.length ? (
                <>
                  <h3 style={{ marginTop: 16 }}>Top restaurants by revenue</h3>
                  <p className="muted" style={{ marginTop: -4 }}>
                    Total orders includes every status; revenue counts delivered orders only.
                  </p>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Restaurant</th>
                          <th>Total orders</th>
                          <th>Delivered</th>
                          <th>Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {stats.topRestaurants.map((t) => (
                          <tr key={t.restaurantId}>
                            <td data-label="Restaurant">{t.name}</td>
                            <td data-label="Total orders">{t.orders}</td>
                            <td data-label="Delivered">{t.deliveredOrders ?? 0}</td>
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

          {activeTab === 'restaurants' ? (
          <section className="panel" aria-labelledby="admin-restaurant-heading">
            <div className="admin-section-head">
              <h2 id="admin-restaurant-heading" style={{ fontSize: 22 }}>
                Restaurants
              </h2>
              {isAdmin ? (
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setRestaurantMode('new');
                    setRForm(EMPTY_RESTAURANT);
                    setRestaurantNotice(null);
                    setRestaurantModalOpen(true);
                  }}
                >
                  + New restaurant
                </button>
              ) : null}
            </div>
            <div className="admin-list" style={{ marginTop: 14 }}>
              {(isAdmin ? restaurants : restaurants.filter((r) => r.id === user.restaurantId)).map((r) => (
                <div className="admin-list-row" key={r.id}>
                  <span className="admin-list-thumb-wrap">
                    <SmartImage src={r.image} alt={r.name} loading={restaurants.indexOf(r) < 3 ? 'eager' : 'lazy'} />
                  </span>
                  <div style={{ flex: '1 1 260px', minWidth: 0 }}>
                    <strong>{r.name}</strong>
                    <p className="card-meta clamp-2">
                      {(r.cuisine || []).join(', ')} — {r.address}
                    </p>
                    <div className="micro-pill-row">
                      <span className={`badge ${r.isOpen ? 'open' : 'closed'}`}>{r.isOpen ? 'Open now' : 'Closed'}</span>
                      <span className="micro-pill">
                        Min <span className="money">{formatPaise(r.minOrder)}</span>
                      </span>
                      {r.etaMinutes ? <span className="micro-pill">~{r.etaMinutes} min</span> : null}
                      {r.opensAt && r.closesAt ? (
                        <span className="micro-pill">
                          {r.opensAt} – {r.closesAt}
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="button secondary small"
                    aria-label={`Edit ${r.name}`}
                    onClick={() => {
                      populateRestaurant(r);
                      setRestaurantNotice(null);
                      setRestaurantModalOpen(true);
                    }}
                  >
                    Edit
                  </button>
                </div>
              ))}
              {restaurants.length === 0 ? <p className="muted">No restaurants yet.</p> : null}
            </div>
            <Modal
              open={restaurantModalOpen}
              onClose={() => setRestaurantModalOpen(false)}
              title={restaurantMode === 'new' ? 'New restaurant' : 'Edit restaurant'}
            >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                withBusy(
                  () => (restaurantMode === 'new' ? restaurantApi.create(restaurantBody()) : restaurantApi.update(selectedRestaurantId, restaurantBody())),
                  restaurantMode === 'new' ? 'Restaurant created.' : 'Restaurant saved.',
                  setRestaurantNotice,
                );
              }}
            >
              {restaurantNotice ? (
                <p role={restaurantNotice.kind === 'error' ? 'alert' : 'status'} className={restaurantNotice.kind === 'error' ? 'field-error' : undefined} style={{ marginBottom: 12 }}>
                  {restaurantNotice.text}
                  {restaurantNotice.details?.map((d, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}>{d}</div>)}
                </p>
              ) : null}
              <div className="form-grid">
              <div className="field">
                <label htmlFor="restaurant-name">Restaurant name</label>
                <input id="restaurant-name" value={rForm.name} onChange={(e) => setRForm({ ...rForm, name: e.target.value })} required />
              </div>
              <div className="field">
                <label htmlFor="restaurant-cuisine">Cuisines (comma separated)</label>
                <input id="restaurant-cuisine" value={rForm.cuisine} onChange={(e) => setRForm({ ...rForm, cuisine: e.target.value })} placeholder="South Indian, Seafood" />
              </div>
              <div className="field span-2">
                <label htmlFor="restaurant-address">Address</label>
                <input id="restaurant-address" value={rForm.address} onChange={(e) => setRForm({ ...rForm, address: e.target.value })} />
              </div>
              <div className="field span-2">
                <label htmlFor="restaurant-description">Description</label>
                <textarea id="restaurant-description" value={rForm.description} onChange={(e) => setRForm({ ...rForm, description: e.target.value })} />
              </div>
              <div className="field span-2">
                <div className="admin-image-row">
                  <span className="admin-img-preview-wrap">
                    {rForm.image ? (
                      <SmartImage src={rForm.image} alt={rForm.name} loading="eager" />
                    ) : (
                      <span className="img-fallback" aria-hidden="true" />
                    )}
                  </span>
                  <div className="admin-img-fields">
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="restaurant-image">Image URL</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id="restaurant-image" value={rForm.image} onChange={(e) => setRForm({ ...rForm, image: e.target.value })} style={{ flex: 1 }} />
                        <button
                          type="button"
                          className="button secondary"
                          style={{ height: '44px', alignSelf: 'flex-end' }}
                          onClick={() => handleFetchImage('restaurant', rForm.image)}
                          disabled={!rForm.image || busy}
                          aria-label="Fetch image from URL"
                        >
                          Fetch
                        </button>
                      </div>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="restaurant-image-upload">Upload restaurant image</label>
                      <input
                        id="restaurant-image-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleImageUpload('restaurant', e)}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <p className="muted span-2" style={{ marginBottom: 0 }}>
                Rating is managed by customer reviews and updates automatically.
              </p>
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
              <label className="span-2" style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 0 }}>
                <input type="checkbox" checked={rForm.isOpen} onChange={(e) => setRForm({ ...rForm, isOpen: e.target.checked })} />
                <span>Open for orders</span>
              </label>
              <div className="span-2">
                <button type="submit" className="button" disabled={busy}>
                  {restaurantMode === 'new' ? 'Create restaurant' : 'Save restaurant'}
                </button>
              </div>
              </div>
            </form>
            </Modal>
          </section>
          ) : null}

          {activeTab === 'foods' ? (
          <section className="panel" aria-labelledby="admin-food-heading">
            <div className="admin-section-head">
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 id="admin-food-heading" style={{ fontSize: 22, marginBottom: 0 }}>
                  Foods
                </h2>
                {isStaff ? (
                  <span className="badge open">{restaurants.find((r) => r.id === user.restaurantId)?.name || ''}</span>
                ) : null}
              </span>
              <button
                type="button"
                className="button"
                onClick={() => {
                  populateFood(null);
                  setFoodNotice(null);
                  setFoodModalOpen(true);
                }}
              >
                + Add food
              </button>
            </div>
            <Modal
              open={foodModalOpen}
              onClose={() => setFoodModalOpen(false)}
              title={editingFoodId ? 'Edit food' : 'Add food'}
            >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                withBusy(
                  () => (editingFoodId ? foodApi.update(editingFoodId, foodBody()) : foodApi.create(foodBody())),
                  editingFoodId ? 'Food saved.' : 'Food added.',
                  setFoodNotice,
                );
              }}
            >
              {foodNotice ? (
                <p role={foodNotice.kind === 'error' ? 'alert' : 'status'} className={foodNotice.kind === 'error' ? 'field-error' : undefined} style={{ marginBottom: 12 }}>
                  {foodNotice.text}
                  {foodNotice.details?.map((d, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}>{d}</div>)}
                </p>
              ) : null}
              <div className="form-grid">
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
              <div className="field span-2">
                <label htmlFor="food-description">Description</label>
                <textarea id="food-description" value={fForm.description} onChange={(e) => setFForm({ ...fForm, description: e.target.value })} />
              </div>
              <div className="field span-2">
                <div className="admin-image-row">
                  <span className="admin-img-preview-wrap">
                    {fForm.image ? (
                      <SmartImage src={fForm.image} alt={fForm.name} loading="eager" />
                    ) : (
                      <span className="img-fallback" aria-hidden="true" />
                    )}
                  </span>
                  <div className="admin-img-fields">
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="food-image">Image URL</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input id="food-image" value={fForm.image} onChange={(e) => setFForm({ ...fForm, image: e.target.value })} style={{ flex: 1 }} />
                        <button
                          type="button"
                          className="button secondary"
                          style={{ height: '44px', alignSelf: 'flex-end' }}
                          onClick={() => handleFetchImage('food', fForm.image)}
                          disabled={!fForm.image || busy}
                          aria-label="Fetch image from URL"
                        >
                          Fetch
                        </button>
                      </div>
                    </div>
                    <div className="field" style={{ marginBottom: 0 }}>
                      <label htmlFor="food-image-upload">Upload food image</label>
                      <input
                        id="food-image-upload"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => handleImageUpload('food', e)}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input type="checkbox" checked={fForm.isVeg} onChange={(e) => setFForm({ ...fForm, isVeg: e.target.checked })} />
                <span>Vegetarian</span>
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 14 }}>
                <input type="checkbox" checked={fForm.isAvailable} onChange={(e) => setFForm({ ...fForm, isAvailable: e.target.checked })} />
                <span>Available</span>
              </label>
              <div className="span-2">
                <button type="submit" className="button" disabled={busy}>
                  {editingFoodId ? 'Save food' : 'Add food'}
                </button>
                {editingFoodId ? (
                  <button
                    type="button"
                    className="button secondary"
                    style={{ marginLeft: 8 }}
                    onClick={() => {
                      populateFood(null);
                      setFoodModalOpen(false);
                    }}
                  >
                    Cancel edit
                  </button>
                ) : null}
              </div>
              </div>
            </form>
            </Modal>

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
              ) : null}
            </div>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table>
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Food</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Type</th>
                    <th>Available</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {foods.map((f) => (
                    <tr key={f.id}>
                      <td data-label="Photo" className="admin-thumb-cell">
                        <SmartImage src={f.image} alt={f.name} size="thumb" />
                      </td>
                      <td data-label="Food">
                        <strong>{f.name}</strong>
                        {isAdmin ? <span className="card-meta" style={{ display: 'block' }}>{restaurants.find((r) => r.id === f.restaurantId)?.name || ''}</span> : null}
                      </td>
                      <td data-label="Category">{f.category || ''}</td>
                      <td data-label="Price" className="money">{formatPaise(f.price)}</td>
                      <td data-label="Type">{f.isVeg ? 'Veg' : 'Non-veg'}</td>
                      <td data-label="Available">{f.isAvailable ? 'Yes' : 'No'}</td>
                      <td data-label="Actions">
                        <button
                          type="button"
                          className="button secondary small"
                          aria-label={`Edit ${f.name}`}
                          onClick={() => {
                            populateFood(f);
                            setFoodNotice(null);
                            setFoodModalOpen(true);
                          }}
                        >
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          className="button secondary small"
                          aria-label={`Mark ${f.name} ${f.isAvailable ? 'unavailable' : 'available'}`}
                          disabled={busy}
                          onClick={() => toggleFoodAvailability(f)}
                        >
                          {f.isAvailable ? 'Mark unavailable' : 'Mark available'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {foodsTotal > 50 ? (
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
              ) : (
                <p className="muted" style={{ marginTop: 12 }}>
                  Showing {foods.length} of {foodsTotal} foods
                </p>
              )}
              {foods.length === 0 ? (
                <p className="muted">
                  {foodsQuery || foodsRestaurantId
                    ? 'No foods match your search/filters.'
                    : 'No food items yet. Add the first one above.'}
                </p>
              ) : null}
            </div>
          </section>
          ) : null}

          {activeTab === 'staff' && isAdmin ? (
            <section className="panel" aria-labelledby="admin-users-heading">
              <div className="admin-section-head">
                <h2 id="admin-users-heading" style={{ fontSize: 22 }}>
                  Staff accounts
                </h2>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setUForm((prev) => ({
                      ...EMPTY_USER,
                      role: prev.role,
                      restaurantId: prev.restaurantId || restaurants[0]?.id || '',
                    }));
                    setStaffNotice(null);
                    setStaffModalMode('create');
                    setStaffModalOpen(true);
                  }}
                >
                  + Add staff
                </button>
              </div>
              <p className="muted">Manage admin and restaurant staff accounts.</p>
              {staffNotice ? (
                <p
                  role={staffNotice.kind === 'error' ? 'alert' : 'status'}
                  className={staffNotice.kind === 'error' ? 'field-error' : undefined}
                  style={staffNotice.kind === 'success' ? { color: 'var(--leaf-dark)', fontWeight: 600 } : undefined}
                >
                  {staffNotice.text}
                </p>
              ) : null}
              <Modal open={staffModalOpen} onClose={() => setStaffModalOpen(false)} title={staffModalMode === 'edit' ? 'Edit account' : 'Create account'}>
              <form onSubmit={submitStaffAccount}>
                <div className="form-grid" style={{ marginBottom: 14 }}>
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
                <div className="span-2">
                  <button type="submit" className="button" disabled={busy}>
                    {staffModalMode === 'edit' ? 'Save account' : 'Create account'}
                  </button>
                </div>
                </div>
              </form>
              </Modal>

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
                            className="button secondary small"
                            aria-label={`Edit ${u.email}`}
                            onClick={() => {
                              populateUser(u);
                              setStaffModalOpen(true);
                            }}
                          >
                            Edit
                          </button>{' '}
                          <button
                            type="button"
                            className="button danger small"
                            aria-label={`Delete ${u.email}`}
                            title={u.id === user.id ? 'You cannot delete your own account' : undefined}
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
                {usersTotal > 50 ? (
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
                ) : (
                  <p className="muted" style={{ marginTop: 12 }}>
                    Showing {managedUsers.length} of {usersTotal} accounts
                  </p>
                )}
                {managedUsers.length === 0 ? <p className="muted">No staff or admin accounts yet besides yours.</p> : null}
              </div>
            </section>
          ) : null}

          {activeTab === 'coupons' && isAdmin ? (
            <section className="panel" aria-labelledby="admin-coupons-heading">
              <div className="admin-section-head">
                <h2 id="admin-coupons-heading" style={{ fontSize: 22 }}>
                  Coupons
                </h2>
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setCForm({ code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true });
                    setEditingCouponId(null);
                    setCouponNotice(null);
                    setCouponModalOpen(true);
                  }}
                >
                  + Add coupon
                </button>
              </div>
              <Modal
                open={couponModalOpen}
                onClose={() => { setCouponModalOpen(false); setEditingCouponId(null); setCForm({ code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true }); }}
                title={editingCouponId ? 'Edit coupon' : 'Create coupon'}
              >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitCoupon();
                }}
              >
                {couponNotice ? (
                  <p role={couponNotice.kind === 'error' ? 'alert' : 'status'} className={couponNotice.kind === 'error' ? 'field-error' : undefined} style={{ marginBottom: 12 }}>
                    {couponNotice.text}
                    {couponNotice.details?.map((d, i) => <div key={i} style={{ fontSize: 13, marginTop: 4 }}>{d}</div>)}
                  </p>
                ) : null}
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="coupon-code">Code</label>
                    <input id="coupon-code" value={cForm.code} onChange={(e) => setCForm({ ...cForm, code: e.target.value.toUpperCase() })} required />
                  </div>
                  <div className="field span-2">
                    <label htmlFor="coupon-description">Description</label>
                    <textarea id="coupon-description" value={cForm.description} onChange={(e) => setCForm({ ...cForm, description: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="coupon-discount-type">Discount type</label>
                    <select id="coupon-discount-type" value={cForm.discountType} onChange={(e) => setCForm({ ...cForm, discountType: e.target.value })}>
                      <option value="percent">Percent</option>
                      <option value="flat">Flat amount</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="coupon-discount-value">Discount value</label>
                    <input id="coupon-discount-value" type="number" min="1" step="1" value={cForm.discountValue} onChange={(e) => setCForm({ ...cForm, discountValue: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label htmlFor="coupon-max-discount">Max discount (₹)</label>
                    <input id="coupon-max-discount" type="number" min="0" step="1" value={cForm.maxDiscountPaise} onChange={(e) => setCForm({ ...cForm, maxDiscountPaise: e.target.value })} placeholder="Optional" />
                  </div>
                  <div className="field">
                    <label htmlFor="coupon-min-order">Minimum order (₹)</label>
                    <input id="coupon-min-order" type="number" min="0" step="1" value={cForm.minimumOrderPaise} onChange={(e) => setCForm({ ...cForm, minimumOrderPaise: e.target.value })} required />
                  </div>
                  <div className="field">
                    <label htmlFor="coupon-expires">Expires at</label>
                    <input id="coupon-expires" type="date" value={cForm.expiresAt} onChange={(e) => setCForm({ ...cForm, expiresAt: e.target.value })} />
                  </div>
                  {isAdmin ? (
                    <div className="field">
                      <label htmlFor="coupon-restaurant">Restaurant</label>
                      <select id="coupon-restaurant" value={cForm.restaurantId} onChange={(e) => setCForm({ ...cForm, restaurantId: e.target.value })}>
                        <option value="">All restaurants (global)</option>
                        {restaurants.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="field">
                      <label htmlFor="coupon-restaurant">Restaurant</label>
                      <input type="hidden" id="coupon-restaurant" value={user.restaurantId} />
                      <p className="muted">{restaurants.find((r) => r.id === user.restaurantId)?.name || ''}</p>
                    </div>
                  )}
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 0 }}>
                    <input type="checkbox" checked={cForm.isActive} onChange={(e) => setCForm({ ...cForm, isActive: e.target.checked })} />
                    <span>Active</span>
                  </label>
                  <div className="span-2">
                    <button type="submit" className="button" disabled={busy}>
                      {editingCouponId ? 'Save coupon' : 'Create coupon'}
                    </button>
                    {editingCouponId ? (
                      <button
                        type="button"
                        className="button secondary"
                        style={{ marginLeft: 8 }}
                        onClick={() => {
                          setCForm({ code: '', description: '', discountType: 'percent', discountValue: '', maxDiscountPaise: '', minimumOrderPaise: '', expiresAt: '', restaurantId: '', isActive: true });
                          setEditingCouponId(null);
                        }}
                      >
                        Cancel edit
                      </button>
                    ) : null}
                  </div>
                </div>
              </form>
              </Modal>
              {coupons.length === 0 ? (
                <p className="muted">No coupons yet. Add your first coupon above.</p>
              ) : (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Description</th>
                          <th>Type</th>
                          <th>Value</th>
                          <th>Max discount</th>
                          <th>Min order</th>
                          <th>Expires</th>
                          <th>Restaurant</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coupons.map((c) => (
                          <tr key={c.id}>
                            <td data-label="Code"><strong>{c.code}</strong></td>
                            <td data-label="Description">{c.description || ''}</td>
                            <td data-label="Type">{c.discountType === 'percent' ? 'Percent' : 'Flat'}</td>
                            <td data-label="Value">{c.discountType === 'percent' ? `${c.discountValue}%` : formatPaise(c.discountValue)}</td>
                            <td data-label="Max discount">{c.maxDiscountPaise ? formatPaise(c.maxDiscountPaise) : '—'}</td>
                            <td data-label="Min order">{c.minimumOrderPaise > 0 ? formatPaise(c.minimumOrderPaise) : '—'}</td>
                            <td data-label="Expires">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString('en-IN') : 'Never'}</td>
                            <td data-label="Restaurant">{c.restaurantId ? restaurants.find((r) => r.id === c.restaurantId)?.name || '' : 'Global'}</td>
                            <td data-label="Status"><span className={`badge ${c.isActive ? 'open' : 'closed'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></td>
                            <td data-label="Actions">
                              <button
                                type="button"
                                className="button secondary small"
                                aria-label={`Edit ${c.code}`}
                                onClick={() => {
                                  populateCoupon(c);
                                  setCouponNotice(null);
                                  setCouponModalOpen(true);
                                }}
                              >
                                Edit
                              </button>{' '}
                              <button
                                type="button"
                                className="button secondary small"
                                aria-label={`Toggle ${c.code}`}
                                disabled={busy}
                                onClick={() => toggleCouponStatus(c)}
                              >
                                {c.isActive ? 'Deactivate' : 'Activate'}
                              </button>{' '}
                              <button
                                type="button"
                                className="button danger small"
                                aria-label={`Delete ${c.code}`}
                                disabled={busy}
                                onClick={() => removeCoupon(c)}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {couponsTotal > 50 ? (
                      <div className="pagination-bar">
                        <button
                          type="button"
                          className="button secondary small"
                          disabled={busy || couponsPage <= 1}
                          onClick={() => setCouponsPage((p) => Math.max(1, p - 1))}
                        >
                          Previous
                        </button>
                        <span className="page-label">
                          Page {couponsPage} of {Math.max(1, Math.ceil(couponsTotal / 50))}
                        </span>
                        <button
                          type="button"
                          className="button secondary small"
                          disabled={busy || couponsPage * 50 >= couponsTotal}
                          onClick={() => setCouponsPage((p) => p + 1)}
                        >
                          Next
                        </button>
                        <span className="muted pagination-showing">Showing {coupons.length} of {couponsTotal} coupons</span>
                      </div>
                    ) : (
                      <p className="muted" style={{ marginTop: 12 }}>
                        Showing {coupons.length} of {couponsTotal} coupons
                      </p>
                    )}
                    </div>
                    </>
              )}
            </section>
          ) : null}
          {activeTab === 'orders' && (isAdmin || isStaff) ? (
            <section className="panel" aria-labelledby="admin-orders-heading">
            <h2 id="admin-orders-heading" style={{ fontSize: 22 }}>
              Orders board
            </h2>
            <div className="admin-toolbar">
              <div className="field" style={{ flex: '0 1 260px' }}>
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
              {isAdmin ? (
                <>
                  <div className="field" style={{ flex: '1 1 200px' }}>
                    <label htmlFor="orders-restaurant-filter">Restaurant</label>
                    <select
                      id="orders-restaurant-filter"
                      value={orderRestaurantId}
                      onChange={(e) => {
                        setOrderRestaurantId(e.target.value);
                        setOrdersPage(1);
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
                  <div className="field" style={{ flex: '1 1 220px' }}>
                    <label htmlFor="orders-search">Search by order ID</label>
                    <input
                      id="orders-search"
                      type="search"
                      value={orderQuery}
                      placeholder="e.g. BW-…"
                      onChange={(e) => {
                        setOrderQuery(e.target.value);
                        setOrdersPage(1);
                      }}
                    />
                  </div>
                </>
              ) : null}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Restaurant</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const nextOptions = nextStatuses(o.status, user.role).filter((s) => s !== o.status);
                    const isTerminal = nextOptions.length === 0;
                    return (
                    <tr key={o.id}>
                      <td data-label="Order">
                        <Link to={`/orders/${o.id}`}>
                          <strong>{o.orderNumber}</strong>
                        </Link>
                        <span className="card-meta order-meta-cell">
                          {new Date(o.createdAt).toLocaleString('en-IN')}
                        </span>
                        {o.contactPhone ? <span className="card-meta order-meta-cell">{o.contactPhone}</span> : null}
                        {o.deliveryAddress?.line ? (
                          <span className="card-meta order-meta-cell">
                            {o.deliveryAddress.line}
                            {o.deliveryAddress.city ? `, ${o.deliveryAddress.city}` : ''}
                          </span>
                        ) : null}
                      </td>
                      <td data-label="Customer">{o.customerName || '—'}</td>
                      <td data-label="Restaurant">
                        {restaurants.find((r) => r.id === o.restaurantId)?.name || ''}
                      </td>
                      <td data-label="Items">{(o.items || []).map((i) => `${i.name} × ${i.quantity}`).join(', ')}</td>
                      <td data-label="Total">
                        <span className="money">{formatPaise(o.total)}</span>
                        {o.paymentMethod ? (
                          <span className="micro-pill" style={{ marginLeft: 6 }}>
                            {o.paymentMethod === 'COD' ? 'COD' : o.paymentMethod}
                          </span>
                        ) : null}
                      </td>
                      <td data-label="Status">
                        {isTerminal ? (
                          <>
                            <span className={`badge ${o.status === 'DELIVERED' ? 'open' : 'closed'}`}>{prettyStatus(o.status)}</span>
                            <button
                              type="button"
                              className="button secondary small"
                              style={{ marginTop: 8 }}
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                reorderFrom(o);
                              }}
                            >
                              Reorder
                            </button>
                          </>
                        ) : (
                          <>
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
                              {nextOptions.map((s) => (
                                <option key={s} value={s}>
                                  {prettyStatus(s)}
                                </option>
                              ))}
                            </select>
                          </>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              {ordersTotal > 50 ? (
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
              ) : (
                <p className="muted" style={{ marginTop: 12 }}>
                  Showing {orders.length} of {ordersTotal} orders
                </p>
              )}
              {orders.length === 0 ? <p className="muted">No orders {statusFilter ? `with status ${prettyStatus(statusFilter)}` : 'yet'}.</p> : null}
            </div>
          </section>
          ) : null}
        </>
      ) : null}
        </div>
      </div>
    </main>
  );
}
