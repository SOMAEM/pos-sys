import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import { formatDate, formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const toCsv = (rows) => {
  if (!rows.length) return '';

  const escape = (value) => {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  };

  const headers = Object.keys(rows[0]);
  return [
    headers.map(escape).join(','),
    ...rows.map((row) => headers.map((header) => escape(row[header])).join(',')),
  ].join('\n');
};

export default function ReportsIndex() {
  const [activeTab, setActiveTab] = useState('sales');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [threshold, setThreshold] = useState('10');
  const [lowOnly, setLowOnly] = useState(false);
  const [salesReport, setSalesReport] = useState(null);
  const [stockReport, setStockReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      setLoading(true);
      setError('');

      try {
        const stockParams = {
          threshold: Number(threshold) || 10,
          lowOnly: lowOnly ? 'true' : 'false',
        };
        const salesParams = {};
        if (fromDate) salesParams.from = fromDate;
        if (toDate) salesParams.to = toDate;

        const [salesResponse, stockResponse] = await Promise.all([
          api.get('/reports/sales', { params: salesParams }),
          api.get('/reports/stock', { params: stockParams }),
        ]);

        if (active) {
          setSalesReport(salesResponse.data.data);
          setStockReport(stockResponse.data.data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load reports.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReports();
    return () => {
      active = false;
    };
  }, [fromDate, toDate, threshold, lowOnly]);

  const salesLineData = useMemo(() => {
    const breakdown = salesReport?.dailyBreakdown || [];
    const revenueByDate = new Map(
      breakdown.map((day) => [day.date, Number(day.revenue) || 0])
    );

    const today = new Date().toISOString().slice(0, 10);
    let startDate;
    let endDate;

    if (fromDate && toDate) {
      startDate = fromDate;
      endDate = toDate;
    } else if (fromDate) {
      startDate = fromDate;
      endDate = today;
    } else if (toDate) {
      endDate = toDate;
      const start = new Date(`${toDate}T00:00:00Z`);
      start.setUTCDate(start.getUTCDate() - 6);
      startDate =
        breakdown[0]?.date && breakdown[0].date < start.toISOString().slice(0, 10)
          ? breakdown[0].date
          : start.toISOString().slice(0, 10);
    } else {
      startDate = breakdown[0]?.date || today;
      endDate = breakdown[breakdown.length - 1]?.date || today;
    }

    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) {
      return breakdown.map((day) => ({
        date: day.date,
        revenue: Number(day.revenue) || 0,
      }));
    }

    const result = [];
    for (let cursor = new Date(start); cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      const date = cursor.toISOString().slice(0, 10);
      result.push({ date, revenue: revenueByDate.get(date) || 0 });
    }
    return result;
  }, [salesReport, fromDate, toDate]);

  const maxDailyRevenue = Math.max(
    ...salesLineData.map((day) => day.revenue),
    1
  );

  const exportCsv = (rows, filename) => {
    const csv = toCsv(rows);
    if (!csv) {
      setError('There is no report data to export.');
      return;
    }

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportSales = () => {
    exportCsv(
      (salesReport?.dailyBreakdown || []).map((day) => ({
        date: day.date,
        salesCount: day.salesCount,
        revenue: day.revenue,
      })),
      'sales-report.csv'
    );
  };

  const exportStock = () => {
    exportCsv(
      (stockReport?.products || []).map((product) => ({
        product: product.name,
        code: product.code || '',
        category: product.category?.name || '',
        currentStock: product.currentStock,
        costPrice: product.costPrice,
        salePrice: product.salePrice,
        stockValue: product.stockValue,
        lowStock: product.lowStock ? 'Yes' : 'No',
      })),
      'stock-report.csv'
    );
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-sm text-base-content/60">
            Review sales performance and inventory valuation.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={activeTab === 'sales' ? exportSales : exportStock}
          disabled={loading}
        >
          Export CSV
        </button>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />

      <div className="mb-4 flex gap-2 border-b border-base-300">
        <button
          type="button"
          className={`border-b-2 px-4 py-2 text-sm font-medium ${
            activeTab === 'sales'
              ? 'border-primary text-primary'
              : 'border-transparent text-base-content/60'
          }`}
          onClick={() => setActiveTab('sales')}
        >
          Sales
        </button>
        <button
          type="button"
          className={`border-b-2 px-4 py-2 text-sm font-medium ${
            activeTab === 'stock'
              ? 'border-primary text-primary'
              : 'border-transparent text-base-content/60'
          }`}
          onClick={() => setActiveTab('stock')}
        >
          Stock
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : activeTab === 'sales' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="date"
              className="input input-bordered w-full"
              aria-label="Sales report from date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
            />
            <input
              type="date"
              className="input input-bordered w-full"
              aria-label="Sales report to date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Revenue</p>
                <p className="text-xl font-bold text-primary">
                  {formatMoney(salesReport?.totalRevenue)}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Collected</p>
                <p className="text-xl font-bold">
                  {formatMoney(salesReport?.totalPaid)}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Outstanding</p>
                <p className="text-xl font-bold text-warning">
                  {formatMoney(salesReport?.totalDue)}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Sales</p>
                <p className="text-xl font-bold">{salesReport?.salesCount || 0}</p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Items sold</p>
                <p className="text-xl font-bold">
                  {salesReport?.totalItemsSold || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="card-title text-lg">Daily revenue</h2>
                {salesLineData.length > 0 && (
                  <p className="text-sm text-base-content/60">
                    {formatDate(salesLineData[0].date)} -{' '}
                    {formatDate(salesLineData[salesLineData.length - 1].date)}
                  </p>
                )}
              </div>
              {salesLineData.length === 0 ? (
                <p className="py-8 text-center text-sm text-base-content/60">
                  No sales in this date range.
                </p>
              ) : (
                <>
                  {(() => {
                    const chartWidth = 650;
                    const chartHeight = 200;
                    const left = 55;
                    const top = 20;
                    const count = salesLineData.length;
                    const xStep = count > 1 ? chartWidth / (count - 1) : 0;
                    const yFor = (revenue) =>
                      top + chartHeight - (revenue / maxDailyRevenue) * chartHeight;
                    const points = salesLineData
                      .map((day, index) => {
                        const x = left + (count > 1 ? index * xStep : chartWidth / 2);
                        return `${x},${yFor(day.revenue)}`;
                      })
                      .join(' ');
                    const labelStep = Math.max(
                      1,
                      Math.ceil(count / 7)
                    );

                    return (
                      <div className="w-full overflow-x-auto">
                        <svg
                          viewBox="0 0 720 260"
                          className="h-64 min-w-[620px] w-full"
                          role="img"
                          aria-label="Sales revenue line chart"
                        >
                          {[0, 1, 2, 3, 4].map((line) => {
                            const y = top + (chartHeight / 4) * line;
                            const value = maxDailyRevenue * (1 - line / 4);
                            return (
                              <g key={line}>
                                <line
                                  x1={left}
                                  y1={y}
                                  x2={left + chartWidth}
                                  y2={y}
                                  stroke="currentColor"
                                  strokeOpacity="0.12"
                                />
                                <text
                                  x={left - 8}
                                  y={y + 4}
                                  textAnchor="end"
                                  fill="#fff"
                                  className="text-[10px]"
                                >
                                  {formatMoney(value)}
                                </text>
                              </g>
                            );
                          })}

                          <polyline
                            points={points}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="3"
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            className="text-primary"
                          />

                          {salesLineData.map((day, index) => {
                            const x =
                              left + (count > 1 ? index * xStep : chartWidth / 2);
                            const y = yFor(day.revenue);
                            return (
                              <g key={day.date}>
                                <circle
                                  cx={x}
                                  cy={y}
                                  r="4"
                                  className="fill-base-100 stroke-primary"
                                  strokeWidth="2"
                                >
                                  <title>
                                    {formatDate(day.date)}: {formatMoney(day.revenue)}
                                  </title>
                                </circle>
                                {(index % labelStep === 0 || index === count - 1) && (
                                  <text
                                    x={x}
                                    y={top + chartHeight + 24}
                                    textAnchor="middle"
                                    fill="#fff"
                                    className="text-[10px]"
                                  >
                                    {formatDate(day.date)}
                                  </text>
                                )}
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="form-control">
              <label className="label" htmlFor="stock-threshold">
                <span className="label-text">Low-stock threshold</span>
              </label>
              <input
                id="stock-threshold"
                type="number"
                className="input input-bordered w-full"
                min="0"
                step="1"
                value={threshold}
                onChange={(event) => setThreshold(event.target.value)}
              />
            </div>
            <label className="label cursor-pointer justify-start gap-3 lg:mt-7">
              <input
                type="checkbox"
                className="checkbox checkbox-primary"
                checked={lowOnly}
                onChange={(event) => setLowOnly(event.target.checked)}
              />
              <span className="label-text">Show low stock only</span>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Products</p>
                <p className="text-xl font-bold">{stockReport?.totalProducts || 0}</p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Units in stock</p>
                <p className="text-xl font-bold">
                  {stockReport?.totalStockCount || 0}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Stock value</p>
                <p className="text-xl font-bold text-primary">
                  {formatMoney(stockReport?.totalStockValue)}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Low stock</p>
                <p className="text-xl font-bold text-warning">
                  {stockReport?.lowStockCount || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Code</th>
                  <th>Category</th>
                  <th>Stock</th>
                  <th>Cost price</th>
                  <th>Sale price</th>
                  <th>Stock value</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(stockReport?.products || []).length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-base-content/60">
                      No stock records match this filter.
                    </td>
                  </tr>
                ) : (
                  stockReport.products.map((product) => (
                    <tr key={product._id}>
                      <td className="font-medium">{product.name}</td>
                      <td>{product.code || '-'}</td>
                      <td>{product.category?.name || '-'}</td>
                      <td>{product.currentStock}</td>
                      <td>{formatMoney(product.costPrice)}</td>
                      <td>{formatMoney(product.salePrice)}</td>
                      <td>{formatMoney(product.stockValue)}</td>
                      <td>
                        <span
                          className={`badge badge-sm ${
                            product.lowStock ? 'badge-warning' : 'badge-success'
                          }`}
                        >
                          {product.lowStock ? 'Low stock' : 'Healthy'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
