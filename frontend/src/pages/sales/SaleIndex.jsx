import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import { formatDateTime, formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const paymentStatusClass = {
  paid: 'badge-success',
  partial: 'badge-warning',
  unpaid: 'badge-error',
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });

export default function SaleIndex() {
  const location = useLocation();
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadSales = async () => {
      setLoading(true);
      try {
        const response = await api.get('/sales');
        if (active) setSales(response.data.data.sales);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load sales.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadSales();
    return () => {
      active = false;
    };
  }, []);

  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase();
    const start = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return sales.filter((sale) => {
      const matchesSearch =
        !query ||
        [
          sale.invoiceNumber,
          sale.customer?.name,
          sale.user?.username,
          ...sale.items.flatMap(({ product }) => [product?.name, product?.code]),
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));

      const createdAt = new Date(sale.createdAt);
      const matchesStatus = !statusFilter || sale.paymentStatus === statusFilter;
      const matchesFromDate = !start || createdAt >= start;
      const matchesToDate = !end || createdAt <= end;

      return matchesSearch && matchesStatus && matchesFromDate && matchesToDate;
    });
  }, [sales, search, statusFilter, fromDate, toDate]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
  };

  const hasFilters = search || statusFilter || fromDate || toDate;

  const printInvoice = (sale) => {
    const printWindow = window.open('', '_blank', 'width=800,height=700');
    if (!printWindow) {
      setError('Allow pop-ups to print the invoice.');
      return;
    }

    const itemRows = sale.items
      .map(
        (item) => `
          <tr>
            <td>${escapeHtml(item.product?.name || 'Product no longer available')}</td>
            <td>${escapeHtml(item.product?.code || '-')}</td>
            <td class="number">${escapeHtml(item.quantity)}</td>
            <td class="number">${escapeHtml(formatMoney(item.unitPrice))}</td>
            <td class="number">${escapeHtml(formatMoney(item.totalPrice))}</td>
          </tr>`
      )
      .join('');

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Invoice ${escapeHtml(sale.invoiceNumber)}</title>
          <style>
            body { color: #111; font: 14px Arial, sans-serif; margin: 32px auto; max-width: 800px; padding: 0 24px; }
            h1, h2, p { margin: 0; }
            h1 { font-size: 26px; }
            .header, .details, .totals { display: flex; justify-content: space-between; gap: 24px; }
            .header { border-bottom: 2px solid #222; padding-bottom: 16px; }
            .details { padding: 20px 0; }
            .muted { color: #555; }
            .label { margin-bottom: 5px; font-size: 12px; text-transform: uppercase; }
            table { border-collapse: collapse; margin: 8px 0 20px; width: 100%; }
            th, td { border-bottom: 1px solid #ccc; padding: 9px 6px; text-align: left; }
            th { background: #f2f2f2; }
            .number { text-align: right; white-space: nowrap; }
            .totals { margin-left: auto; max-width: 300px; }
            .totals dl { margin: 0; width: 100%; }
            .totals dl div { display: flex; justify-content: space-between; gap: 24px; padding: 4px 0; }
            .grand-total { border-top: 1px solid #222; font-size: 16px; font-weight: bold; margin-top: 4px; padding-top: 8px !important; }
            footer { border-top: 1px solid #ccc; color: #555; margin-top: 36px; padding-top: 12px; text-align: center; }
            @media print { body { margin: 0 auto; padding: 0; } }
          </style>
        </head>
        <body>
          <header class="header">
            <div>
              <h1>Mart POS</h1>
              <p class="muted">Sales invoice</p>
            </div>
            <div style="text-align: right">
              <h2>${escapeHtml(sale.invoiceNumber)}</h2>
              <p class="muted">${escapeHtml(formatDateTime(sale.createdAt))}</p>
            </div>
          </header>
          <section class="details">
            <div>
              <p class="label muted">Billed to</p>
              <p>${escapeHtml(sale.customer?.name || 'Walk-in customer')}</p>
              <p class="muted">${escapeHtml(sale.customer?.phone || '')}</p>
            </div>
            <div style="text-align: right">
              <p class="label muted">Cashier</p>
              <p>${escapeHtml(sale.user?.username || '-')}</p>
              <p class="muted">Payment: ${escapeHtml(sale.paymentStatus)}</p>
            </div>
          </section>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Code</th>
                <th class="number">Qty</th>
                <th class="number">Unit price</th>
                <th class="number">Subtotal</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
          <section class="totals">
            <dl>
              <div class="grand-total"><dt>Total</dt><dd>${escapeHtml(formatMoney(sale.totalCost))}</dd></div>
              <div><dt>Paid</dt><dd>${escapeHtml(formatMoney(sale.paidAmount))}</dd></div>
              <div><dt>Balance due</dt><dd>${escapeHtml(formatMoney(sale.dueAmount))}</dd></div>
              <div><dt>Change</dt><dd>${escapeHtml(formatMoney(sale.changeAmount))}</dd></div>
            </dl>
          </section>
          <footer>Thank you for your purchase!</footer>
        </body>
      </html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.setTimeout(() => printWindow.print(), 250);
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-sm text-base-content/60">Search and review completed sales.</p>
        </div>
        <Link to="/sales/new" className="btn btn-primary btn-sm">
          Create new sale
        </Link>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />
      {location.state?.createdInvoice && (
        <div role="status" className="alert alert-success mb-4">
          Sale {location.state.createdInvoice} created.
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          className="input input-bordered w-full lg:col-span-2"
          placeholder="Search invoice, customer, product, or code"
          aria-label="Search sales"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="select select-bordered w-full"
          aria-label="Filter by payment status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">All payment statuses</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <input
          type="date"
          className="input input-bordered w-full"
          aria-label="Sales from date"
          value={fromDate}
          max={toDate || undefined}
          onChange={(event) => setFromDate(event.target.value)}
        />
        <input
          type="date"
          className="input input-bordered w-full"
          aria-label="Sales to date"
          value={toDate}
          min={fromDate || undefined}
          onChange={(event) => setToDate(event.target.value)}
        />
      </div>

      <div className="mb-3 flex items-center justify-between text-sm text-base-content/60">
        <span>
          Showing {filteredSales.length} of {sales.length} sales
        </span>
        {hasFilters && (
          <button type="button" className="link link-primary" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : filteredSales.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          {sales.length ? 'No sales match these filters.' : 'No sales yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Date</th>
                <th>Cashier</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
                <th className="text-right">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale) => (
                <tr key={sale._id}>
                  <td className="font-medium">
                    <Link to={`/sales/${sale._id}`} className="link link-primary">
                      {sale.invoiceNumber}
                    </Link>
                  </td>
                  <td>{formatDateTime(sale.createdAt)}</td>
                  <td>{sale.user?.username || '-'}</td>
                  <td>{sale.customer?.name || 'Walk-in'}</td>
                  <td>{sale.items.reduce((total, item) => total + item.quantity, 0)}</td>
                  <td>{formatMoney(sale.totalCost)}</td>
                  <td>{formatMoney(sale.paidAmount)}</td>
                  <td>{formatMoney(sale.dueAmount)}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${paymentStatusClass[sale.paymentStatus] || 'badge-ghost'}`}
                    >
                      {sale.paymentStatus}
                    </span>
                  </td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => printInvoice(sale)}
                      aria-label={`Print invoice ${sale.invoiceNumber}`}
                    >
                      Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}
