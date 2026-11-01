const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please add a product name'],
      trim: true,
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please add a description'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Please add a price'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      required: [true, 'Please add a category'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters'],
    },
    sku: {
      type: String,
      unique: true,
      sparse: true, // Allows multiple documents without an sku value
      trim: true,
    },
    stockQuantity: {
      type: Number,
      required: [true, 'Please add a stock quantity'],
      min: [0, 'Stock quantity cannot be negative'],
      validate: { validator: Number.isInteger, message: 'Stock quantity must be a whole number' },
      default: 0,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
      // Only web addresses: blocks javascript: and data: URLs being stored.
      match: [/^(https?:\/\/\S+)?$/i, 'Image address must start with http:// or https://'],
    },
    isActive: {
      type: Boolean,
      default: true, // Lets a product be "delisted" without deleting it
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product', productSchema);