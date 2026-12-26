import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import SuccessModal from '../../components/SuccessModal.jsx';
import { formatDateTime, formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const paymentStatusClass = {
  paid: 'badge-success',
  partial: 'badge-warning',
  unpaid: 'badge-error',
};

export default function SaleIndex() {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [savingSale, setSavingSale] = useState(false);
  const [saleForm, setSaleForm] = useState({
    customer: '',
    paidAmount: '',
    items: [{ product: '', quantity: '1' }],
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  const openCreateSale = async () => {
    setError('');
    setSaleForm({
      customer: '',
      paidAmount: '',
      items: [{ product: '', quantity: '1' }],
    });
    setCreateOpen(true);
    setOptionsLoading(true);

    try {
      const [customerResponse, productResponse] = await Promise.all([
        api.get('/customers'),
        api.get('/products'),
      ]);
      setCustomers(customerResponse.data.data);
      setProducts(productResponse.data.data.products);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load customers and products.'));
    } finally {
      setOptionsLoading(false);
    }
  };

  const productById = useMemo(
    () => new Map(products.map((product) => [product._id, product])),
    [products]
  );
  const saleTotal = saleForm.items.reduce((total, item) => {
    const product = productById.get(item.product);
    return total + (product ? product.salePrice * Number(item.quantity || 0) : 0);
  }, 0);

  const updateSaleItem = (index, changes) => {
    setSaleForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...changes } : item
      ),
    }));
  };

  const handleCreateSale = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (saleForm.items.some((item) => !item.product)) {
      setError('Choose a product for every sale item.');
      return;
    }

    for (const item of saleForm.items) {
      const product = productById.get(item.product);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        setError('Item quantities must be whole numbers greater than zero.');
        return;
      }
      if (!product || quantity > product.currentStock) {
        setError(`Not enough stock available for ${product?.name || 'a selected product'}.`);
        return;
      }
    }

    const paidAmount = Number(saleForm.paidAmount);
    if (!Number.isFinite(paidAmount) || paidAmount < 0) {
      setError('Paid amount must be zero or more.');
      return;
    }
    if (paidAmount < saleTotal && !saleForm.customer) {
      setError('Select a customer when the sale has an unpaid balance.');
      return;
    }

    setSavingSale(true);
    try {
      const response = await api.post('/sales', {
        customer: saleForm.customer || undefined,
        paidAmount,
        items: saleForm.items.map(({ product, quantity }) => ({
          product,
          quantity: Number(quantity),
        })),
      });
      setSales((current) => [response.data.data.sale, ...current]);
      setCreateOpen(false);
      setSuccess(`Sale ${response.data.data.sale.invoiceNumber} created.`);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the sale.'));
    } finally {
      setSavingSale(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-sm text-base-content/60">Search and review completed sales.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={openCreateSale}
        >
          Create new sale
        </button>
      </div>

      <SuccessModal
        open={Boolean(success)}
        message={success}
        onClose={() => setSuccess('')}
      />
      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />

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
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale) => (
                <tr key={sale._id}>
                  <td className="font-medium">{sale.invoiceNumber}</td>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {createOpen && (
        <div className="modal modal-open">
          <div className="modal-box max-h-[90vh] max-w-3xl overflow-y-auto">
            <h2 className="text-lg font-bold">Create new sale</h2>
            {optionsLoading ? (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg"></span>
              </div>
            ) : (
              <form onSubmit={handleCreateSale} className="mt-4 space-y-4">
                <div className="form-control">
                  <label className="label" htmlFor="sale-customer">
                    <span className="label-text">Customer</span>
                  </label>
                  <select
                    id="sale-customer"
                    className="select select-bordered w-full"
                    value={saleForm.customer}
                    onChange={(event) =>
                      setSaleForm((current) => ({ ...current, customer: event.target.value }))
                    }
                  >
                    <option value="">Walk-in customer</option>
                    {customers.map((customer) => (
                      <option key={customer._id} value={customer._id}>
                        {customer.name}{customer.phone ? ` (${customer.phone})` : ''}
                      </option>
                    ))}
                  </select>
                  <span className="label-text-alt mt-1 text-base-content/60">
                    A customer is required if the sale will have a balance due.
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Items</h3>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      onClick={() =>
                        setSaleForm((current) => ({
                          ...current,
                          items: [...current.items, { product: '', quantity: '1' }],
                        }))
                      }
                      disabled={!products.some(
                        (product) =>
                          product.currentStock > 0 &&
                          !saleForm.items.some((item) => item.product === product._id)
                      )}
                    >
                      Add item
                    </button>
                  </div>

                  {saleForm.items.map((item, index) => (
                    <div key={index} className="grid gap-3 rounded-lg border border-base-300 p-3 sm:grid-cols-[1fr_6rem_8rem_auto] sm:items-end">
                      <div className="form-control">
                        <label className="label" htmlFor={`sale-product-${index}`}>
                          <span className="label-text">Product</span>
                        </label>
                        <select
                          id={`sale-product-${index}`}
                          className="select select-bordered w-full"
                          value={item.product}
                          onChange={(event) =>
                            updateSaleItem(index, { product: event.target.value })
                          }
                          required
                        >
                          <option value="">Choose a product</option>
                          {products.map((product) => {
                            const usedInAnotherRow = saleForm.items.some(
                              (otherItem, otherIndex) =>
                                otherIndex !== index && otherItem.product === product._id
                            );
                            return (
                              <option
                                key={product._id}
                                value={product._id}
                                disabled={product.currentStock < 1 || usedInAnotherRow}
                              >
                                {product.name} — {formatMoney(product.salePrice)} · stock {product.currentStock}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div className="form-control">
                        <label className="label" htmlFor={`sale-quantity-${index}`}>
                          <span className="label-text">Quantity</span>
                        </label>
                        <input
                          id={`sale-quantity-${index}`}
                          type="number"
                          className="input input-bordered w-full"
                          min="1"
                          max={productById.get(item.product)?.currentStock || undefined}
                          step="1"
                          value={item.quantity}
                          onChange={(event) =>
                            updateSaleItem(index, { quantity: event.target.value })
                          }
                          required
                        />
                      </div>
                      <div className="pb-3 text-sm text-base-content/70 sm:text-right">
                        {formatMoney(
                          (productById.get(item.product)?.salePrice || 0) *
                            Number(item.quantity || 0)
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-error"
                        onClick={() =>
                          setSaleForm((current) => ({
                            ...current,
                            items: current.items.filter((_, itemIndex) => itemIndex !== index),
                          }))
                        }
                        disabled={saleForm.items.length === 1}
                        aria-label={`Remove item ${index + 1}`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-base-200 p-4">
                    <span className="text-sm text-base-content/60">Sale total</span>
                    <p className="text-xl font-bold">{formatMoney(saleTotal)}</p>
                  </div>
                  <div className="form-control">
                    <label className="label" htmlFor="sale-paid-amount">
                      <span className="label-text">Paid amount</span>
                    </label>
                    <input
                      id="sale-paid-amount"
                      type="number"
                      className="input input-bordered w-full"
                      min="0"
                      step="0.01"
                      value={saleForm.paidAmount}
                      onChange={(event) =>
                        setSaleForm((current) => ({
                          ...current,
                          paidAmount: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div className="modal-action">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => setCreateOpen(false)}
                    disabled={savingSale}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={savingSale || !saleForm.items.length}
                  >
                    {savingSale && <span className="loading loading-spinner loading-sm"></span>}
                    Create sale
                  </button>
                </div>
              </form>
            )}
          </div>
          <button
            type="button"
            className="modal-backdrop"
            onClick={() => !savingSale && setCreateOpen(false)}
          >
            close
          </button>
        </div>
      )}
    </div>
  );
}
