
// LESSON 2 - EXTENSION: Supplier model
// PURPOSE: store supplier details for purchase invoices and stock buying

// 1. Load Mongoose
const mongoose = require('mongoose');

// 2. Create the Supplier schema
const supplierSchema = new mongoose.Schema(
  {
    // 2.1 The supplier business name
    businessName: {
      type: String,
      required: [true, 'Supplier business name is required'],
      trim: true,
    },
    // 2.2 The contact person name
    name: {
      type: String,
      default: '',
      trim: true,
    },
    // 2.3 Supplier phone number
    phone: {
      type: String,
      default: '',
      trim: true,
    },
    // 2.4 Supplier address
    address: {
      type: String,
      default: '',
    },
    // 2.5 Optional note about the supplier
    note: {
      type: String,
      default: '',
    },
  },
  {
    // 2.6 Add createdAt and updatedAt automatically
    timestamps: true,
  }
);

// 3. Create and export the Supplier model
const Supplier = mongoose.model('Supplier', supplierSchema);

module.exports = Supplier;
