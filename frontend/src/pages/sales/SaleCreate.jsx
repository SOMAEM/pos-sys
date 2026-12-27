import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

export default function SaleCreate() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('available');
  const [customer, setCustomer] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const loadOptions = async () => {
      try {
        const [customerResponse, productResponse] = await Promise.all([
          api.get('/customers'),
          api.get('/products'),
        ]);
        if (active) {
          setCustomers(customerResponse.data.data);
          setProducts(productResponse.data.data.products);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load customers and products.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const productById = useMemo(
    () => new Map(products.map((product) => [product._id, product])),
    [products]
  );

  const categories = useMemo(() => {
    const categoryMap = new Map();
    products.forEach((product) => {
      if (product.category?._id) {
        categoryMap.set(product.category._id, product.category);
      }
    });
    return [...categoryMap.values()];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        [product.name, product.code, product.category?.name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      const matchesCategory =
        !categoryFilter || product.category?._id === categoryFilter;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'available' && product.currentStock > 0) ||
        (stockFilter === 'unavailable' && product.currentStock <= 0);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const total = items.reduce((sum, item) => {
    const product = productById.get(item.product);
    return sum + (product ? product.salePrice * item.quantity : 0);
  }, 0);
  const paid = Number(paidAmount) || 0;
  const due = Math.max(total - paid, 0);
  const change = Math.max(paid - total, 0);

  const addProduct = (product) => {
    setItems((current) => {
      const existing = current.find((item) => item.product === product._id);
      if (existing) {
        if (existing.quantity >= product.currentStock) return current;
        return current.map((item) =>
          item.product === product._id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product: product._id, quantity: 1 }];
    });
  };

  const updateQuantity = (productId, value) => {
    const quantity = Number(value);
    const product = productById.get(productId);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > product.currentStock) {
      return;
    }

    setItems((current) =>
      current.map((item) =>
        item.product === productId ? { ...item, quantity } : item
      )
    );
  };

  const removeProduct = (productId) => {
    setItems((current) => current.filter((item) => item.product !== productId));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!items.length) {
      setError('Add at least one product to the sale.');
      return;
    }

    const amountPaid = Number(paidAmount);
    if (!Number.isFinite(amountPaid) || amountPaid < 0) {
      setError('Paid amount must be zero or more.');
      return;
    }
    if (amountPaid < total && !customer) {
      setError('Select a customer when the sale has an unpaid balance.');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/sales', {
        customer: customer || undefined,
        paidAmount: amountPaid,
        items: items.map(({ product, quantity }) => ({ product, quantity })),
      });
      navigate('/sales', { state: { createdInvoice: response.data.data.sale.invoiceNumber } });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the sale.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/sales" className="link link-primary text-sm">
            Back to sales
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Create new sale</h1>
          <p className="text-sm text-base-content/60">Select products and complete payment.</p>
        </div>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <section>
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <input
                type="search"
                className="input input-bordered w-full sm:col-span-3 lg:col-span-1"
                placeholder="Search product name or code"
                aria-label="Search products"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                className="select select-bordered w-full"
                aria-label="Filter products by category"
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <select
                className="select select-bordered w-full"
                aria-label="Filter products by stock"
                value={stockFilter}
                onChange={(event) => setStockFilter(event.target.value)}
              >
                <option value="available">In stock</option>
                <option value="all">All stock</option>
                <option value="unavailable">Out of stock</option>
              </select>
            </div>

            <p className="mb-3 text-sm text-base-content/60">
              {filteredProducts.length} products
            </p>
            {filteredProducts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
                No products match these filters.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => {
                  const cartItem = items.find((item) => item.product === product._id);
                  const soldOut = product.currentStock <= 0;
                  const maxReached = cartItem?.quantity >= product.currentStock;

                  return (
                    <article
                      key={product._id}
                      className="card overflow-hidden border border-base-300 bg-base-100 shadow-sm"
                    >
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-40 w-full bg-base-200 object-cover"
                      />
                      <div className="card-body gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="card-title text-base">{product.name}</h2>
                          <span
                            className={`badge badge-sm ${soldOut ? 'badge-error' : 'badge-success'}`}
                          >
                            {soldOut ? 'Out of stock' : `${product.currentStock} in stock`}
                          </span>
                        </div>
                        <p className="text-xs text-base-content/60">
                          {product.code || 'No code'} · {product.category?.name || 'Uncategorized'}
                        </p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="font-semibold">{formatMoney(product.salePrice)}</span>
                          <button
                            type="button"
                            className={`btn btn-sm ${cartItem ? 'btn-outline' : 'btn-primary'}`}
                            onClick={() => addProduct(product)}
                            disabled={soldOut || maxReached}
                          >
                            {soldOut ? 'Unavailable' : maxReached ? `Added ${cartItem.quantity}` : cartItem ? `Add one (${cartItem.quantity})` : 'Add to sale'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="rounded-lg border border-base-300 bg-base-100 p-4 xl:sticky xl:top-4">
            <h2 className="text-lg font-bold">Current sale</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="form-control">
                <label className="label" htmlFor="sale-customer">
                  <span className="label-text">Customer</span>
                </label>
                <select
                  id="sale-customer"
                  className="select select-bordered w-full"
                  value={customer}
                  onChange={(event) => setCustomer(event.target.value)}
                >
                  <option value="">Walk-in customer</option>
                  {customers.map((entry) => (
                    <option key={entry._id} value={entry._id}>
                      {entry.name}{entry.phone ? ` (${entry.phone})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {items.length === 0 ? (
                <p className="rounded-lg bg-base-200 p-4 text-center text-sm text-base-content/60">
                  Add products to start this sale.
                </p>
              ) : (
                <div className="max-h-72 space-y-3 overflow-y-auto">
                  {items.map((item) => {
                    const product = productById.get(item.product);
                    if (!product) return null;

                    return (
                      <div key={item.product} className="border-b border-base-200 pb-3">
                        <div className="flex justify-between gap-2">
                          <p className="font-medium">{product.name}</p>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs text-error"
                            onClick={() => removeProduct(item.product)}
                            aria-label={`Remove ${product.name}`}
                          >
                            Remove
                          </button>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <input
                            type="number"
                            className="input input-bordered input-sm w-20"
                            aria-label={`Quantity for ${product.name}`}
                            min="1"
                            max={product.currentStock}
                            step="1"
                            value={item.quantity}
                            onChange={(event) =>
                              updateQuantity(item.product, event.target.value)
                            }
                          />
                          <span className="text-sm">
                            {formatMoney(product.salePrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1 border-t border-base-300 pt-3">
                <div className="flex justify-between font-semibold">
                  <span>Total</span>
                  <span>{formatMoney(total)}</span>
                </div>
                <div className="flex justify-between text-sm text-base-content/60">
                  <span>Balance due</span>
                  <span>{formatMoney(due)}</span>
                </div>
                {change > 0 && (
                  <div className="flex justify-between text-sm text-base-content/60">
                    <span>Change</span>
                    <span>{formatMoney(change)}</span>
                  </div>
                )}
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
                  value={paidAmount}
                  onChange={(event) => setPaidAmount(event.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-full"
                disabled={saving || items.length === 0}
              >
                {saving && <span className="loading loading-spinner loading-sm"></span>}
                Complete sale
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
