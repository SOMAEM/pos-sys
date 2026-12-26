// LESSON 2 - EXTENSION: Purchase model
// PURPOSE: store purchase invoices from suppliers with embedded item lines

// 1. Load Mongoose
const mongoose = require('mongoose');

// 2. Create the embedded PurchaseItem subdocument schema
const purchaseItemSchema = new mongoose.Schema(
  {
    // 2.1 Product reference
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Item product is required'],
    },
    // 2.2 Quantity bought
    quantity: {
      type: Number,
      required: [true, 'Item quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    // 2.3 Copied cost price at the time of purchase
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
    },
    // 2.4 Line total (quantity x unitPrice)
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
    },
  },
  {
    // 2.5 Subdocuments do not need their own _id
    _id: false,
  }
);

// 3. Create the Purchase schema
const purchaseSchema = new mongoose.Schema(
  {
    // 3.1 The user who recorded the purchase
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Purchase must have a user'],
    },
    // 3.2 The supplier we bought from
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: [true, 'Purchase must have a supplier'],
    },
    // 3.3 Unique invoice number (for example PUR-00001)
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
    },
    // 3.4 The date printed on the purchase invoice
    purchaseDate: {
      type: Date,
      default: Date.now,
    },
    // 3.5 Embedded list of items bought
    items: {
      type: [purchaseItemSchema],
      required: [true, 'Purchase items are required'],
      validate: {
        validator: (val) => Array.isArray(val) && val.length > 0,
        message: 'Purchase must have at least one item',
      },
    },
    // 3.6 Total purchase amount
    totalCost: {
      type: Number,
      required: [true, 'Total cost is required'],
    },
    // 3.7 Amount paid to the supplier
    paidAmount: {
      type: Number,
      default: 0,
    },
    // 3.8 Amount still owed to the supplier
    dueAmount: {
      type: Number,
      default: 0,
    },
    // 3.9 Change returned by the supplier (if paid more than totalCost)
    changeAmount: {
      type: Number,
      default: 0,
    },
    // 3.10 Payment status (paid, partial, or unpaid)
    paymentStatus: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      required: [true, 'Payment status is required'],
    },
  },
  {
    // 3.11 Add createdAt and updatedAt automatically
    timestamps: true,
  }
);

// 4. Create and export the Purchase model
const Purchase = mongoose.model('Purchase', purchaseSchema);

module.exports = Purchase;
