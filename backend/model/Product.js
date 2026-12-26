// LESSON 2 - STEP 7: Product model
// PURPOSE: store product details, pricing, and stock levels

// 1. Load Mongoose
const mongoose = require('mongoose');

// 2. Create the Product schema
const productSchema = new mongoose.Schema(
  {
    // 2.1 The product name
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    // 2.2 Category reference (FK)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product must belong to a category'],
    },
    // 2.3 Product code or barcode (unique, sparse so empty values do not collide)
    code: {
      type: String,
      unique: true,
      trim: true,
    },
    // 2.4 Optional image URL
    imageUrl: {
      type: String, // ../../public/upload/image.jpg, base64
      default: '',
      trim: true,
    },
    // 2.5 Cost price (what the mart pays)
    costPrice: {
      type: Number,
      required: [true, 'Cost price is required'],
      min: [0, 'Cost price cannot be negative'],
    },
    // 2.6 Sale price (what customers pay)
    salePrice: {
      type: Number,
      required: [true, 'Sale price is required'],
      min: [0, 'Sale price cannot be negative'],
    },
    // 2.7 Current stock available in the mart
    currentStock: {
      type: Number,
      default: 0,
      min: [0, 'Stock cannot be negative'],
    },
    // 2.8 Optional note or description
    note: {
      type: String,
      default: '',
    },
  },
  {
    // 2.9 Add createdAt and updatedAt automatically
    timestamps: true,
  }
);

// 3. Create and export the Product model
const Product = mongoose.model('Product', productSchema);

module.exports = Product;
