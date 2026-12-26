const mongoose = require('mongoose')

//sale item
const saleItemSchema = mongoose.Schema({
    product:{
        type: mongoose.Schema.Types.ObjectId,
        require: true
    },
    quantity:{
        type: Number,
        required:true
    },
    unitPrice:{
        type:Number,
        require:true,
         min: [1, 'Quantity must be at least 1'],
    },
    totalPrice:{
        type: Number,
        required: [true, 'Total price is required'],
    }
},{
     _id: false
})


//
// 3. Create the Sale schema
const saleSchema = new mongoose.Schema(
  {
    // 3.1 The cashier who completed the sale
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sale must have a user'],
    },
    // 3.2 Optional customer (empty means walk-in customer)
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },
    // 3.3 Unique invoice number (for example INV-00001)
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
    },
    // 3.4 Embedded list of items sold
    items: {
      type: [saleItemSchema],
      required: [true, 'Sale items are required'],
      validate: {
        validator: (val) => Array.isArray(val) && val.length > 0,
        message: 'Sale must have at least one item',
      },
    },
    // 3.5 Total invoice amount (named totalCost to match the lesson book)
    totalCost: {
      type: Number,
      required: [true, 'Total cost is required'],
    },
    // 3.6 Amount paid by the customer
    paidAmount: {
      type: Number,
      default: 0,
    },
    // 3.7 Amount still owed by the customer (if paid less than totalCost)
    dueAmount: {
      type: Number,
      default: 0,
    },
    // 3.8 Change returned to the customer (if paid more than totalCost)
    changeAmount: {
      type: Number,
      default: 0,
    },
    // 3.9 Payment status (paid, partial, or unpaid)
    paymentStatus: {
      type: String,
      enum: ['paid', 'partial', 'unpaid'],
      required: [true, 'Payment status is required'],
    },
  },
  {
    // 3.10 Add createdAt and updatedAt automatically
    timestamps: true,
  }
);

const Sale = mongoose.model('Sale',saleSchema);
module.exports = Sale;