const Purchase = require('../model/Purchase');
const Supplier = require('../model/Supplier');
const Product = require('../model/Product');
const User = require('../model/User');
const getNextSequence = require('../utils/counter');
// 3. Get all purchases
const getAllPurchases = async (req, res) => {
  try {
    // 3. Find purchases and populate display fields
    const purchases = await Purchase.find()
      .sort({ createdAt: -1 })
      .populate('user', 'username email')
      .populate('supplier', 'businessName name phone')
      .populate('items.product', 'name code');
      
    // 4. Send response
    res.status(200).json({
      status: 'success',
      data: {
        count: purchases.length,
        purchases,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

// 2. Create a new purchase
const createPurchase = async (req, res) => {
  try {
    // 1. Read input
    const { supplier, paidAmount, items, purchaseDate } = req.body;

    // 2. Validate purchase items
    if (!items || items.length === 0) {
      return res.status(400).json({
        status: 'fail',
        message: 'Purchase items are empty',
      });
    }

    // 3. A supplier is always required for a purchase
    if (!supplier) {
      return res.status(400).json({
        status: 'fail',
        message: 'Supplier is required',
      });
    }

    const existingSupplier = await Supplier.findById(supplier);
    if (!existingSupplier) {
      return res.status(404).json({
        status: 'fail',
        message: 'Supplier not found',
      });
    }

    

    // 4. Validate every product and compute totals
    const checkedItems = [];
    let totalCost = 0;

    for (const item of items) {
      const quantity = Number(item.quantity);
      if (!item.product || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          status: 'fail',
          message: 'Each item needs a valid product and whole-number quantity',
        });
      }

      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({
          status: 'fail',
          message: 'Product not found',
        });
      }

      // 4.1 Buy at the cost price from the database, never from the client
      const unitPrice = product.costPrice;
      const totalPrice = unitPrice * quantity;

      checkedItems.push({
        productDoc: product,
        product: product._id,
        quantity,
        unitPrice,
        totalPrice,
      });

      totalCost += totalPrice;
    }

    // 5. Work out payment details
    const paid = Number(paidAmount);
    if (paidAmount !== undefined && paidAmount !== '' && (!Number.isFinite(paid) || paid < 0)) {
      return res.status(400).json({
        status: 'fail',
        message: 'Paid amount must be zero or more',
      });
    }

    const finalPaid = Number.isFinite(paid) && paid > 0 ? paid : 0;
    let dueAmount = 0;
    let changeAmount = 0;
    let paymentStatus = 'paid';

    if (finalPaid >= totalCost) {
      changeAmount = finalPaid - totalCost; // 123.40,120
      dueAmount = 0;
      paymentStatus = 'paid';
    } else {
      changeAmount = 0;
      dueAmount = totalCost - finalPaid;
      paymentStatus = finalPaid === 0 ? 'unpaid' : 'partial';
    }

    // 6. Get next atomic purchase invoice number
    const nextSeq = await getNextSequence('purchase');
    const invoiceNumber = 'PUR-' + String(nextSeq).padStart(5, '0');//'PUR-00001'

    // 7. Increase product stock
    for (const checkedItem of checkedItems) {
      checkedItem.productDoc.currentStock += checkedItem.quantity;
      await checkedItem.productDoc.save();
    }

    // 8. Save Purchase document
    const purchase = await Purchase.create({
      user: req.user._id,
      supplier,
      invoiceNumber,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
      items: checkedItems.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      totalCost,
      paidAmount: finalPaid,
      dueAmount,
      changeAmount,
      paymentStatus,
    });

    // 9. Populate details for response
    const populatedPurchase = await Purchase.findById(purchase._id)
      .populate('user', 'username email')
      .populate('supplier', 'businessName name phone')
      .populate('items.product', 'name code');

    // 10. Send response
    res.status(201).json({
      status: 'success',
      data: {
        purchase: populatedPurchase,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

// 4. Get one purchase by id
const getPurchase = async (req, res) => {
  try {
    // 1. Find purchase
    const purchase = await Purchase.findById(req.params.id)
      .populate('user', 'username email')
      .populate('supplier', 'businessName name phone address')
      .populate('items.product', 'name code imageUrl costPrice');

    // 2. Check if found
    if (!purchase) {
      return res.status(404).json({
        status: 'fail',
        message: 'Purchase invoice not found',
      });
    }

    // 3. Send response
    res.status(200).json({
      status: 'success',
      data: { purchase },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

module.exports = {createPurchase,getAllPurchases,getPurchase}


