import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import { formatMoney } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

export default function InventoryIndex() {
  const [report, setReport] = useState(null);
  const [thresholdInput, setThresholdInput] = useState('10');
  const [threshold, setThreshold] = useState(10);
  const [lowOnly, setLowOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadInventory = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await api.get('/reports/stock', {
          params: {
            threshold,
            lowOnly: lowOnly ? 'true' : 'false',
          },
        });
        if (active) setReport(response.data.data);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load inventory.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInventory();
    return () => {
      active = false;
    };
  }, [threshold, lowOnly]);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const products = report?.products || [];
    if (!query) return products;

    return products.filter((product) =>
      [product.name, product.code, product.category?.name]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [report, search]);

  const applyThreshold = (event) => {
    event.preventDefault();
    const value = Number(thresholdInput);
    if (!Number.isInteger(value) || value < 0) {
      setError('Stock threshold must be a whole number of zero or more.');
      return;
    }
    setThreshold(value);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Inventory</h1>
        <p className="text-sm text-base-content/60">
          Review stock levels, low-stock products, and inventory value.
        </p>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />

      <form
        onSubmit={applyThreshold}
        className="mb-4 flex flex-col gap-3 rounded-lg border border-base-300 bg-base-100 p-4 sm:flex-row sm:items-end"
      >
        <label className="form-control w-full sm:max-w-xs" htmlFor="inventory-threshold">
          <span className="label-text mb-1">Low-stock threshold</span>
          <input
            id="inventory-threshold"
            type="number"
            className="input input-bordered w-full"
            min="0"
            step="1"
            value={thresholdInput}
            onChange={(event) => setThresholdInput(event.target.value)}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          Apply threshold
        </button>
        <label className="label cursor-pointer justify-start gap-3 sm:ml-auto">
          <input
            type="checkbox"
            className="checkbox checkbox-primary"
            checked={lowOnly}
            onChange={(event) => setLowOnly(event.target.checked)}
          />
          <span className="label-text">Show low stock only</span>
        </label>
      </form>

      {loading && !report ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Products</p>
                <p className="text-xl font-bold">{report?.totalProducts || 0}</p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Units in stock</p>
                <p className="text-xl font-bold">{report?.totalStockCount || 0}</p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">Inventory value</p>
                <p className="text-xl font-bold text-primary">
                  {formatMoney(report?.totalStockValue)}
                </p>
              </div>
            </div>
            <div className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body p-4">
                <p className="text-sm text-base-content/60">
                  Low stock (≤ {report?.threshold ?? threshold})
                </p>
                <p className="text-xl font-bold text-warning">
                  {report?.lowStockCount || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-3 flex flex-col gap-2 text-sm text-base-content/60 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing {filteredProducts.length}
              {lowOnly ? ' low-stock' : ''} products
            </span>
            <input
              type="search"
              className="input input-bordered input-sm w-full sm:max-w-xs"
              placeholder="Search products"
              aria-label="Search inventory"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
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
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-base-content/60">
                      No products match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => (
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
        </>
      )}
    </div>
  );
}
