// LESSON 2 - STEP 6: Counter model
// PURPOSE: store sequence numbers for auto-incrementing invoice numbers

// 1. Load Mongoose
const mongoose = require('mongoose');

// 2. Create the Counter schema with a string _id
const counterSchema = new mongoose.Schema(
  {
    // 2.1 The counter name is the _id (for example "invoice")
    _id: { //INV-
      type: String,
      required: true,
    },
    // 2.2 The current sequence value
    sequence_value: { //00001
      type: Number,
      default: 0,
    },
  },
  {
    // 2  .3 Add createdAt and updatedAt automatically
    timestamps: true,
  }
);

// 3. Create and export the Counter model
const Counter = mongoose.model('Counter', counterSchema);

module.exports = Counter;
