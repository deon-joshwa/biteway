const mongoose = require('mongoose');
const env = require('../config/env');

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    cuisine: {
      type: [String],
      required: true,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'At least one cuisine is required.',
      },
    },
    address: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    isOpen: { type: Boolean, default: true },
    minOrder: {
      type: Number,
      required: true,
      default: env.money.minOrderPaise,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'minOrder must be an integer amount in paise.',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Restaurant || mongoose.model('Restaurant', restaurantSchema);
