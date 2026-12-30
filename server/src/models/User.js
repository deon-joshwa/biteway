const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    line: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    pincode: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^\d{6}$/.test(value),
        message: 'pincode must be 6 digits.',
      },
    },
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (value) => /^[6-9]\d{9}$/.test(value),
        message: 'phone must be a 10-digit Indian mobile number.',
      },
    },
    role: {
      type: String,
      enum: ['customer', 'restaurant_staff', 'admin'],
      default: 'customer',
    },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
    },
    addresses: {
      type: [addressSchema],
      default: [],
      validate: {
        validator: (value) => value.length <= 5,
        message: 'A user can have at most 5 saved addresses.',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
