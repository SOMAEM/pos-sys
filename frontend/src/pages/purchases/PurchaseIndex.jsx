import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import { formatDate, formatDateTime, formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const paymentStatusClass = {
  paid: 'badge-success',
  partial: 'badge-warning',
  unpaid: 'badge-error',
};

export default function PurchaseIndex() {
  const location = useLocation();
  const [purchases, setPurchases] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadPurchases = async () => {
      setLoading(true);
      try {
        const response = await api.get('/purchases');
        if (active) setPurchases(response.data.data.purchases);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load purchases.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPurchases();
    return () => {
      active = false;
    };
  }, []);

  const filteredPurchases = useMemo(() => {
    const query = search.trim().toLowerCase();
    const start = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return purchases.filter((purchase) => {
      const matchesSearch =
        !query ||
        [
          purchase.invoiceNumber,
          purchase.supplier?.businessName,
          purchase.supplier?.name,
          purchase.user?.username,
          ...purchase.items.flatMap(({ product }) => [product?.name, product?.code]),
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));

      const purchaseDate = new Date(purchase.purchaseDate || purchase.createdAt);
      const matchesStatus =
        !statusFilter || purchase.paymentStatus === statusFilter;
      const matchesFromDate = !start || purchaseDate >= start;
      const matchesToDate = !end || purchaseDate <= end;

      return matchesSearch && matchesStatus && matchesFromDate && matchesToDate;
    });
  }, [purchases, search, statusFilter, fromDate, toDate]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setFromDate('');
    setToDate('');
  };

  const hasFilters = search || statusFilter || fromDate || toDate;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Purchases</h1>
          <p className="text-sm text-base-content/60">
            Search and review supplier purchase invoices.
          </p>
        </div>
        <Link to="/purchases/new" className="btn btn-primary btn-sm">
          Create new purchase
        </Link>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />
      {location.state?.createdInvoice && (
        <div role="status" className="alert alert-success mb-4">
          Purchase {location.state.createdInvoice} created.
        </div>
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="search"
          className="input input-bordered w-full lg:col-span-2"
          placeholder="Search invoice, supplier, product, or code"
          aria-label="Search purchases"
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
          aria-label="Purchases from date"
          value={fromDate}
          max={toDate || undefined}
          onChange={(event) => setFromDate(event.target.value)}
        />
        <input
          type="date"
          className="input input-bordered w-full"
          aria-label="Purchases to date"
          value={toDate}
          min={fromDate || undefined}
          onChange={(event) => setToDate(event.target.value)}
        />
      </div>

      <div className="mb-3 flex items-center justify-between text-sm text-base-content/60">
        <span>
          Showing {filteredPurchases.length} of {purchases.length} purchases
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
      ) : filteredPurchases.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          {purchases.length ? 'No purchases match these filters.' : 'No purchases yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Purchase date</th>
                <th>Recorded by</th>
                <th>Supplier</th>
                <th>Items</th>
                <th>Total cost</th>
                <th>Paid</th>
                <th>Due</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredPurchases.map((purchase) => (
                <tr key={purchase._id}>
                  <td className="font-medium">{purchase.invoiceNumber}</td>
                  <td title={formatDateTime(purchase.purchaseDate)}>
                    {formatDate(purchase.purchaseDate)}
                  </td>
                  <td>{purchase.user?.username || '-'}</td>
                  <td>{purchase.supplier?.businessName || '-'}</td>
                  <td>
                    {purchase.items.reduce(
                      (total, item) => total + item.quantity,
                      0
                    )}
                  </td>
                  <td>{formatMoney(purchase.totalCost)}</td>
                  <td>{formatMoney(purchase.paidAmount)}</td>
                  <td>{formatMoney(purchase.dueAmount)}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${paymentStatusClass[purchase.paymentStatus] || 'badge-ghost'}`}
                    >
                      {purchase.paymentStatus}
                    </span>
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
