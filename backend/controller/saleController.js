const Sale = require("../model/Sale");
const Customer = require('../model/Customer')
const Product = require('../model/Product')
const getNextSequence = require('../utils/counter');

//get all sale
const getAllSales = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { user: req.user._id };
    const sales = await Sale.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'username')
      .populate('customer', 'name phone')
      .populate('items.product', 'name code');

    return res.status(200).json({
      status: "success",
      data: { sales },
    });
  } catch (err) {
    return res.status(500).json({
      status: "fail",
      message: err.message,
    });
  }
};

const createSale = async (req, res) => {
  try {
    const { customer, paidAmount, items } = req.body;
    // 2. Validate cart items
    if (!items || items.length === 0) {
      return res.status(400).json({
        status: "fail",
        message: "Cart is empty",
      });
    }

    // 3. Verify customer if provided
    if (customer) {
      const existingCustomer = await Customer.findById(customer);
      if (!existingCustomer) {
        return res.status(404).json({
          status: "fail",
          message: "Customer not found",
        });
      }
    }

    // 4. Validate every product and compute totals
    const checkedItems = [];
    let totalCost = 0;

    for (const item of items) {
      if (!item.product || !item.quantity || item.quantity < 1) {
        return res.status(400).json({
          status: "fail",
          message: "Each item needs a valid product and quantity",
        });
      }

      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({
          status: "fail",
          message: "Product not found",
        });
      }

      if (product.currentStock < item.quantity) {
        return res.status(400).json({
          status: "fail",
          message: `Not enough stock for ${product.name}`,
        });
      }

      const unitPrice = product.salePrice; // costPrice , salePrice
      const totalPrice = unitPrice * item.quantity;

      checkedItems.push({
        productDoc: product,
        product: product._id,
        quantity: item.quantity,
        unitPrice,
        totalPrice,
      });

      totalCost += totalPrice;
    }

    // 5. Work out payment details
    const paid = Number(paidAmount) || 0;
    let dueAmount = 0; // left over
    let changeAmount = 0; // return? 
    let paymentStatus = "paid";

    if (paid >= totalCost) {
      changeAmount = paid - totalCost;
      dueAmount = 0;
      paymentStatus = "paid";
    } else {
      if (!customer) {
        return res.status(400).json({
          status: "fail",
          message: "Customer must be selected when payment is less than total",
        });
      }
      changeAmount = 0;
      dueAmount = totalCost - paid;
      paymentStatus = paid === 0 ? "unpaid" : "partial";
    }

    // 6. Get next atomic invoice number
    const nextSeq = await getNextSequence("invoice");
    const invoiceNumber = "INV-" + String(nextSeq).padStart(5, "0");

    // 7. Reduce product stock
    for (const checkedItem of checkedItems) {
      checkedItem.productDoc.currentStock -= checkedItem.quantity;
      await checkedItem.productDoc.save();
    }

    // 8. Save Sale document
    const sale = await Sale.create({
      user: req.user._id,
      customer: customer || null,
      invoiceNumber,
      items: checkedItems.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
      })),
      totalCost,
      paidAmount: paid,
      dueAmount,
      changeAmount,
      paymentStatus,
    });

    // 9. Populate details for response
    const populatedSale = await Sale.findById(sale._id)
      .populate("user", "username")
      .populate("customer", "name phone")
      .populate("items.product", "name code");

    // 10. Send response
    res.status(201).json({
      status: "success",
      data: {
        sale: populatedSale,
      },
    });
  } catch (err) {
    return res.status(500).json({
        status: 'fail',
        message: err.message
    })
  }
};

const getSale = async (req, res) => {
  try {
    // 1. Find sale
    const sale = await Sale.findById(req.params.id)
      .populate('user', 'username email')
      .populate('customer', 'name phone address')
      .populate('items.product', 'name code imageUrl salePrice');


    // 2. Check if found
    if (!sale) {
      return res.status(404).json({
        status: 'fail',
        message: 'Sale invoice not found',
      });
    }

    // 3. Cashiers only view own sales
    if (
      req.user.role === 'cashier' &&
      sale.user._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        status: 'fail',
        message: 'You do not have permission to view this invoice',
      });
    }

    // 4. Send response
    res.status(200).json({
      status: 'success',
      data: { sale },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};


module.exports = { createSale, getAllSales, getSale };
