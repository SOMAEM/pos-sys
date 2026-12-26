// 1. Load Sale and Product models
const Sale = require("../model/Sale");
const Product = require("../model/Product");

// 2. Sales report with date range filter and daily breakdown
const getSalesReport = async (req, res) => {
  try {
    // 1. Read query parameters
    const { from, to } = req.query;
    //from: 2016-12-01
    //to: 2016-12-06

    // 2. Build date filter
    const filter = {};
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        filter.createdAt.$gte = new Date(`${from}T00:00:00.000Z`); //$gte means >=
      }
      if (to) {
        filter.createdAt.$lte = new Date(`${to}T23:59:59.999Z`); //$lte means <=
      }
    }

    // filter = {
    //   createdAt: {
    //     $gte: "2016-12-1T00:00:00.0000Z", >=  .split('T')[0]
    //     $lte: "2016-12-06T23:59:59.999Z", <=
    //   },
    // };



    // 3. Find matching sales = []
    const sales = await Sale.find(filter).sort({ createdAt: 1 });

    // 4. Calculate report totals using plain JavaScript
    let totalRevenue = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let totalItemsSold = 0;
    const dailyMap = {};

    for (const sale of sales) {
      totalRevenue += sale.totalCost;
      totalPaid += sale.paidAmount;
      totalDue += sale.dueAmount;

      for (const item of sale.items) {
        totalItemsSold += item.quantity;
      }

      const dateKey = sale.createdAt.toISOString().split("T")[0];// "2023-08-15T00:00.000Z" => ["2023-08-15","00:00.000Z"] =>
      if (!dailyMap[dateKey]) {
        dailyMap[dateKey] = {
          date: dateKey,
          salesCount: 0,
          revenue: 0,
        };
      }
      dailyMap[dateKey].salesCount += 1;
      dailyMap[dateKey].revenue += sale.totalCost;
    }

    // 5. Convert daily map to array
    const dailyBreakdown = Object.values(dailyMap);

    // 6. Send response
    res.status(200).json({
      status: "success",
      data: {
        totalRevenue,
        totalPaid,
        totalDue,
        salesCount: sales.length,
        totalItemsSold,
        dailyBreakdown,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

// 3. Stock valuation and low-stock report
const getStockReport = async (req, res) => {
  try {
    // 1. Read query parameters
    const threshold = Number(req.query.threshold) || 10;
    const lowOnly = req.query.lowOnly === 'true';

    // 2. Find all products
    const allProducts = await Product.find()
      .populate('category', 'name')
      .sort('name');

    // 3. Compute stock values
    let totalStockCount = 0;
    let totalStockValue = 0;
    let lowStockCount = 0;
    const productRows = [];

    //[] => {},{}
    for (const product of allProducts) {
      const isLowStock = product.currentStock <= threshold;// 5?
      const stockValue = product.currentStock * product.costPrice;

      totalStockCount += product.currentStock; //4
      totalStockValue += stockValue;
      if (isLowStock) lowStockCount += 1;

      if (!lowOnly || isLowStock) {
        productRows.push({
          _id: product._id,
          name: product.name,
          code: product.code,
          category: product.category,
          currentStock: product.currentStock,
          costPrice: product.costPrice,
          salePrice: product.salePrice,
          stockValue,
          lowStock: isLowStock,
        });
      }
    }

    // 4. Send response
    res.status(200).json({
      status: 'success',
      data: {
        threshold,
        totalProducts: allProducts.length,
        totalStockCount,
        totalStockValue,
        lowStockCount,
        products: productRows,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    // 1. Calculate today's date range
    const now = new Date();
    const startOfToday = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)
    );
    const endOfToday = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        23,
        59,
        59,
        999
      )
    );

    // 2. Find today's sales
    const todaySales = await Sale.find({
      createdAt: { $gte: startOfToday, $lte: endOfToday },
    });

    let todayRevenue = 0;
    for (const sale of todaySales) {
      todayRevenue += sale.totalCost;
    }

    // 3. Count products and low stock
    const allProducts = await Product.find();
    let lowStockCount = 0;
    for (const product of allProducts) {
      if (product.currentStock <= 10) {
        lowStockCount += 1;
      }
    }

    // 4. Calculate total due
    const allSales = await Sale.find({}, 'dueAmount');
    let totalDue = 0;
    for (const sale of allSales) {
      totalDue += sale.dueAmount || 0;
    }

    // 5. Send response
    res.status(200).json({
      status: 'success',
      data: {
        todayRevenue,
        todaySalesCount: todaySales.length,
        totalProducts: allProducts.length,
        lowStockCount,
        totalDue,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message,
    });
  }
};

module.exports = { getSalesReport, getStockReport, getDashboardStats };
