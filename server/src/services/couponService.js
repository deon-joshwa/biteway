const Coupon = require('../models/Coupon');
const Restaurant = require('../models/Restaurant');
const { ApiError } = require('../middleware/errorHandler');

function serializeCoupon(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    code: plain.code,
    description: plain.description || '',
    discountType: plain.discountType,
    discountValue: plain.discountValue,
    maxDiscountPaise: plain.maxDiscountPaise ?? null,
    minimumOrderPaise: plain.minimumOrderPaise || 0,
    expiresAt: plain.expiresAt instanceof Date ? plain.expiresAt.toISOString() : plain.expiresAt || null,
    isActive: Boolean(plain.isActive),
    restaurantId: plain.restaurantId ? String(plain.restaurantId) : null,
    createdAt: plain.createdAt instanceof Date ? plain.createdAt.toISOString() : plain.createdAt,
  };
}

async function resolveCoupon(code, subtotal, restaurantId) {
  const normalized = String(code || '').trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });
  if (!coupon) {
    throw new ApiError(404, 'COUPON_NOT_FOUND', 'Coupon code not found.');
  }
  if (!coupon.isActive) {
    throw new ApiError(409, 'COUPON_INACTIVE', 'This coupon is no longer active.');
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(409, 'COUPON_EXPIRED', 'This coupon has expired.');
  }
  if (coupon.restaurantId && String(coupon.restaurantId) !== String(restaurantId)) {
    throw new ApiError(409, 'COUPON_NOT_APPLICABLE', 'This coupon does not apply to this restaurant.');
  }
  if (subtotal < (coupon.minimumOrderPaise || 0)) {
    throw new ApiError(409, 'COUPON_MIN_NOT_MET', 'Order subtotal is below this coupon minimum.', [
      `Minimum order for this coupon is ${coupon.minimumOrderPaise} paise.`,
    ]);
  }
  return coupon;
}

async function createCoupon(data) {
  const existing = await Coupon.findOne({ code: data.code });
  if (existing) {
    throw new ApiError(409, 'COUPON_CODE_TAKEN', 'A coupon with this code already exists.');
  }
  if (data.restaurantId) {
    const restaurant = await Restaurant.findById(data.restaurantId);
    if (!restaurant) {
      throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
    }
  }
  return Coupon.create({
    ...data,
    maxDiscountPaise: data.maxDiscountPaise ?? null,
    minimumOrderPaise: data.minimumOrderPaise || 0,
    expiresAt: data.expiresAt || null,
    isActive: data.isActive !== undefined ? data.isActive : true,
    restaurantId: data.restaurantId || null,
  });
}

async function listCoupons({ isActive, page, limit }) {
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive;
  const [docs, total] = await Promise.all([
    Coupon.find(filter).sort({ code: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Coupon.countDocuments(filter),
  ]);
  return { data: docs.map(serializeCoupon), page, limit, total };
}

async function getCouponById(id) {
  const coupon = await Coupon.findById(id);
  if (!coupon) {
    throw new ApiError(404, 'NOT_FOUND', 'Coupon not found.');
  }
  return coupon;
}

async function updateCoupon(id, data) {
  const coupon = await getCouponById(id);
  if (data.code && data.code !== coupon.code) {
    const existing = await Coupon.findOne({ code: data.code });
    if (existing) {
      throw new ApiError(409, 'COUPON_CODE_TAKEN', 'A coupon with this code already exists.');
    }
  }
  if (data.restaurantId) {
    const restaurant = await Restaurant.findById(data.restaurantId);
    if (!restaurant) {
      throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
    }
  }
  // Validate discountValue against existing coupon's discountType
  if (data.discountValue !== undefined) {
    const discountType = data.discountType || coupon.discountType;
    if (discountType === 'percent' && data.discountValue > 100) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
        'discountValue for percent coupons must be between 1 and 100.'
      ]);
    }
    if (discountType === 'flat' && data.discountValue < 1) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
        'discountValue for flat coupons must be a positive integer.'
      ]);
    }
  }
  Object.assign(coupon, data);
  await coupon.save();
  return coupon;
}

async function deleteCoupon(id) {
  const coupon = await getCouponById(id);
  const snapshot = serializeCoupon(coupon);
  await coupon.deleteOne();
  return snapshot;
}

async function getValidCouponsForCheckout(restaurantId, subtotal) {
  const now = new Date();
  const coupons = await Coupon.find({
    isActive: true,
    $and: [
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] },
      { $or: [{ restaurantId: null }, { restaurantId: restaurantId }] },
    ],
    minimumOrderPaise: { $lte: subtotal },
  }).sort({ code: 1 }).lean();
  return coupons.map(serializeCoupon);
}

module.exports = {
  serializeCoupon,
  resolveCoupon,
  createCoupon,
  listCoupons,
  updateCoupon,
  deleteCoupon,
  getValidCouponsForCheckout,
};
