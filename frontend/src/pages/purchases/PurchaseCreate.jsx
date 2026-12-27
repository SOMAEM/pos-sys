import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

export default function PurchaseCreate() {
  const navigate = useNavigate();
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [items, setItems] = useState([]);
  const [supplier, setSupplier] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [paidAmount, setPaidAmount] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadOptions = async () => {
      try {
        const [supplierResponse, productResponse] = await Promise.all([
          api.get('/suppliers'),
          api.get('/products'),
        ]);
        if (active) {
          setSuppliers(supplierResponse.data.data.suppliers);
          setProducts(productResponse.data.data.products);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load suppliers and products.'));
        }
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

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const total = items.reduce((sum, item) => {
    const product = productById.get(item.product);
    return sum + (product ? product.costPrice * item.quantity : 0);
  }, 0);
  const paid = Number(paidAmount) || 0;
  const due = Math.max(total - paid, 0);
  const change = Math.max(paid - total, 0);

  const addProduct = (product) => {
    setItems((current) => {
      const existing = current.find((item) => item.product === product._id);
      if (existing) {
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
    if (!Number.isInteger(quantity) || quantity < 1) return;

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

    if (!supplier) {
      setError('Select a supplier.');
      return;
    }
    if (!items.length) {
      setError('Add at least one product to the purchase.');
      return;
    }

    const amountPaid = Number(paidAmount);
    if (!Number.isFinite(amountPaid) || amountPaid < 0) {
      setError('Paid amount must be zero or more.');
      return;
    }

    setSaving(true);
    try {
      const response = await api.post('/purchases', {
        supplier,
        purchaseDate,
        paidAmount: amountPaid,
        items: items.map(({ product, quantity }) => ({ product, quantity })),
      });
      navigate('/purchases', {
        state: {
          createdInvoice: response.data.data.purchase.invoiceNumber,
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the purchase.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="mb-6">
        <Link to="/purchases" className="link link-primary text-sm">
          Back to purchases
        </Link>
        <h1 className="mt-1 text-2xl font-bold">Create new purchase</h1>
        <p className="text-sm text-base-content/60">
          Select a supplier and add products to increase inventory.
        </p>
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
                className="input input-bordered w-full sm:col-span-2"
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
            </div>

            <p className="mb-3 text-sm text-base-content/60">
              {filteredProducts.length} products
            </p>
            {filteredProducts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
                No products match this search.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.map((product) => {
                  const cartItem = items.find((item) => item.product === product._id);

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
                          <span className="badge badge-sm badge-ghost">
                            {product.currentStock} in stock
                          </span>
                        </div>
                        <p className="text-xs text-base-content/60">
                          {product.code || 'No code'} · {product.category?.name || 'Uncategorized'}
                        </p>
                        <p className="text-xs text-base-content/60">
                          Stock: {product.currentStock}
                        </p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="font-semibold">
                            {formatMoney(product.costPrice)}
                          </span>
                          <button
                            type="button"
                            className={`btn btn-sm ${cartItem ? 'btn-outline' : 'btn-primary'}`}
                            onClick={() => addProduct(product)}
                          >
                            {cartItem
                              ? `Add one (${cartItem.quantity})`
                              : 'Add to purchase'}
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
            <h2 className="text-lg font-bold">Purchase details</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="form-control">
                <label className="label" htmlFor="purchase-supplier">
                  <span className="label-text">Supplier</span>
                </label>
                <select
                  id="purchase-supplier"
                  className="select select-bordered w-full"
                  value={supplier}
                  onChange={(event) => setSupplier(event.target.value)}
                  required
                >
                  <option value="">Select a supplier</option>
                  {suppliers.map((entry) => (
                    <option key={entry._id} value={entry._id}>
                      {entry.businessName}
                      {entry.name ? ` (${entry.name})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label" htmlFor="purchase-date">
                  <span className="label-text">Purchase date</span>
                </label>
                <input
                  id="purchase-date"
                  type="date"
                  className="input input-bordered w-full"
                  value={purchaseDate}
                  onChange={(event) => setPurchaseDate(event.target.value)}
                  required
                />
              </div>

              {items.length === 0 ? (
                <p className="rounded-lg bg-base-200 p-4 text-center text-sm text-base-content/60">
                  Add products to start this purchase.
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
                            step="1"
                            value={item.quantity}
                            onChange={(event) =>
                              updateQuantity(item.product, event.target.value)
                            }
                          />
                          <span className="text-sm">
                            {formatMoney(product.costPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="space-y-1 border-t border-base-300 pt-3">
                <div className="flex justify-between font-semibold">
                  <span>Total cost</span>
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
                <label className="label" htmlFor="purchase-paid-amount">
                  <span className="label-text">Paid amount</span>
                </label>
                <input
                  id="purchase-paid-amount"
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
                Complete purchase
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
