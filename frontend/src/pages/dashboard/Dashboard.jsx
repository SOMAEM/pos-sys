// 1. Load React helpers, routing, the API client, and helpers
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';
import ErrorModal from '../../components/ErrorModal.jsx';

// 2. The dashboard page
export function Dashboard() {
  // 1. State
  // 1.1 The four card values
  const [stats, setStats] = useState({
    todayRevenue: 0,
    todaySalesCount: 0,
    totalProducts: 0,
    lowStockCount: 0,
    totalDue: 0,
  });
  // 1.2 Loading and error flags
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  // 1.3 Daily revenue used by the chart
  const [daily, setDaily] = useState([]);

  // 2. Read the current user
  const { user, loading: authLoading } = useAuth();

  // 3. Load the numbers when the page opens
  useEffect(() => {
    if (!user) return;

    // 3.1 Track whether the page is still open
    let active = true;

    const loadStats = async () => {
      setLoading(true);
      setError('');

      try {
        if (user.role === 'admin') {
          // 3.2 Admin reads the shop-wide report and the last 7 days of sales
          const end = new Date();
          const start = new Date();
          start.setUTCDate(start.getUTCDate() - 6);

          const [dashRes, salesRes] = await Promise.all([
            api.get('/reports/dashboard'),
            api.get('/reports/sales', {
              params: {
                from: start.toISOString().slice(0, 10),
                to: end.toISOString().slice(0, 10),
              },
            }),
          ]);

          if (active) {
            setStats(dashRes.data.data);
            setDaily(salesRes.data.data.dailyBreakdown);
          }
        } else {
          // 3.3 Cashier builds a small summary from their own sales and products
          const [salesRes, productsRes] = await Promise.all([
            api.get('/sales'),
            api.get('/products'),
          ]);

          const sales = salesRes.data.data.sales;
          const products = productsRes.data.data.products;
          const today = new Date().toISOString().slice(0, 10);

          const todaySales = sales.filter(
            (sale) => sale.createdAt.slice(0, 10) === today
          );

          // 3.4 Group this cashier's sales by day for the chart
          const revenueByDay = {};
          for (const sale of sales) {
            const key = sale.createdAt.slice(0, 10);
            revenueByDay[key] = (revenueByDay[key] || 0) + sale.totalCost;
          }

          if (active) {
            setStats({
              todayRevenue: todaySales.reduce((sum, sale) => sum + sale.totalCost, 0),
              todaySalesCount: todaySales.length,
              totalProducts: products.length,
              lowStockCount: products.filter((product) => product.currentStock <= 10).length,
              totalDue: sales.reduce((sum, sale) => sum + (sale.dueAmount || 0), 0),
            });
            setDaily(
              Object.entries(revenueByDay).map(([date, revenue]) => ({ date, revenue }))
            );
          }
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load the dashboard.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadStats();

    return () => {
      active = false;
    };
  }, [user]);

  // 3.5 Build the chart data
  // 3.5.1 Group revenue by date
  const revenueByDate = {};
  for (const day of daily) {
    revenueByDate[day.date] = (revenueByDate[day.date] || 0) + day.revenue;
  }



  // 3.5.2 Build the last 7 days, including days with no sales
  const last7Days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - i);
    const key = date.toISOString().slice(0, 10);
    last7Days.push({
      key,
      label: date.toLocaleDateString(undefined, {
        weekday: 'short',
        timeZone: 'UTC',
      }),
      revenue: revenueByDate[key] || 0,
    });
  }

  const maxRevenue = Math.max(...last7Days.map((day) => day.revenue), 1);
  const healthyStock = Math.max(stats.totalProducts - stats.lowStockCount, 0);
  const lowStockPercent = stats.totalProducts
    ? (stats.lowStockCount / stats.totalProducts) * 100
    : 0;

  // 4. Show a spinner while loading
  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  // 5. Render the dashboard
  return (
    <div>
      {/* 5.1 Page title */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-base-content/60">
            Welcome back, {user.username} ({user.role})
          </p>
        </div>
        <Link to="/sales/new" className="btn btn-primary btn-sm">
          New sale
        </Link>
      </div>

      {/* 5.2 Error message */}
      <ErrorModal open={Boolean(error)} message={error} onClose={() => setError('')} />

      {/* 5.3 Four stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <p className="text-sm text-base-content/60">Today's revenue</p>
            <p className="text-2xl font-bold text-primary">{formatMoney(stats.todayRevenue)}</p>
          </div>
        </div>

        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <p className="text-sm text-base-content/60">Today's sales</p>
            <p className="text-2xl font-bold">{stats.todaySalesCount}</p>
          </div>
        </div>

        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <p className="text-sm text-base-content/60">Products</p>
            <p className="text-2xl font-bold">{stats.totalProducts}</p>
          </div>
        </div>

        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <p className="text-sm text-base-content/60">Low stock</p>
            <p className="text-2xl font-bold text-warning">{stats.lowStockCount}</p>
          </div>
        </div>
      </div>


      {/* 5.4 Charts */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* 5.4.1 Revenue for the last 7 days */}
        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-lg">Revenue - last 7 days</h2>
            <div className="flex h-40 items-end gap-2">
              {last7Days.map((day) => (
                <div key={day.key} className="flex h-full flex-1 flex-col justify-end">
                  <div
                    className="w-full rounded-t bg-primary transition-all"
                    style={{
                      height: `${Math.max(
                        (day.revenue / maxRevenue) * 140,
                        day.revenue > 0 ? 6 : 2
                      )}px`,
                    }}
                    title={`${day.label}: ${formatMoney(day.revenue)}`}
                  ></div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              {last7Days.map((day) => (
                <span
                  key={day.key}
                  className="flex-1 text-center text-xs text-base-content/60"
                >
                  {day.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 5.4.2 Stock health */}
        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <h2 className="card-title text-lg">Stock health</h2>
            <div className="flex flex-col items-center justify-around gap-4 sm:flex-row">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9155"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    className={
                      stats.totalProducts > 0 ? 'text-success' : 'text-base-300'
                    }
                  />
                  {stats.lowStockCount > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.9155"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      className="text-warning"
                      pathLength="100"
                      strokeDasharray={`${lowStockPercent} ${100 - lowStockPercent}`}
                      strokeLinecap="round"
                    />
                  )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold">{stats.lowStockCount}</span>
                  <span className="text-xs text-base-content/60">low stock</span>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-success"></span>
                  <span>Healthy: {healthyStock}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-warning"></span>
                  <span>Low stock: {stats.lowStockCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-base-300"></span>
                  <span>Total products: {stats.totalProducts}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* 5.5 Extra summary line */}
      <div className="mt-4 flex flex-col gap-3 rounded-lg border border-base-300 bg-base-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-base-content/70">
          {user.role === 'admin'
            ? `Total money still owed by customers: ${formatMoney(stats.totalDue)}`
            : `Your unpaid due amount: ${formatMoney(stats.totalDue)}`}
        </p>
        <Link to={user.role === 'admin' ? '/reports' : '/sales'} className="btn btn-ghost btn-sm">
          {user.role === 'admin' ? 'Open reports' : 'View my sales'}
        </Link>
      </div>
    </div>
  );
}
