// LESSON 3 - STEP 4: Products page
// PURPOSE: list, search, filter, create, edit, and delete products

// 1. Load React helpers, the API client, auth context, and components
import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatMoney } from '../../utils/format.js';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import ErrorModal from '../../components/ErrorModal.jsx';
import SuccessModal from '../../components/SuccessModal.jsx';
import ProductImage from '../../components/ProductImage.jsx';
import { getErrorMessage } from '../../utils/errors.js';

// 2. The empty form used for a new product
const emptyForm = {
  name: '',
  category: '',
  code: '',
  imageUrl: '',
  costPrice: '',
  salePrice: '',
  currentStock: '',
  note: '',
};

// 3. The products page
export default function ProductIndex() {
  // 1. State
  // 1.1 Lists

  //products = []
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  // 1.2 Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  // 1.3 Page states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // 1.4 Form modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  // 1.5 Delete states
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // 2. Read the current user to hide admin buttons
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // 3. Load the category dropdown once
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await api.get('/categories');
        setCategories(res.data.data.categories);
      } catch (err) {
        setError(getErrorMessage(err, 'Could not load categories.'));
      }
    };

    loadCategories();
  }, []);

  // 4. Load products whenever the search or category filter changes
  useEffect(() => {
    // 4.1 Track whether the page is still open
    let active = true;

    const loadProducts = async () => {
      setLoading(true);
      setError('');

      try {
        // 4.2 Send only the filters that are filled in
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (categoryFilter) params.category = categoryFilter;

        const res = await api.get('/products', { params });
        if (active) setProducts(res.data.data.products);
        
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load products.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProducts();

    return () => {
      active = false;
    };
  }, [search, categoryFilter]);

  // 5. Reload the product list after a change
  const reloadProducts = async () => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (categoryFilter) params.category = categoryFilter;
    const res = await api.get('/products', { params });
    setProducts(res.data.data.products);
  };

  // 6. Open the form for a new product
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };
  // 7. Open the form with an existing product
  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name || '',
      category: product.category?._id || '',
      code: product.code || '',
      imageUrl: product.imageUrl || '',
      costPrice: String(product.costPrice ?? ''),
      salePrice: String(product.salePrice ?? ''),
      currentStock: String(product.currentStock ?? ''),
      note: product.note || '',
    });
    setFormOpen(true);
  };

  // 7.1 Upload the chosen image, then save its URL in the form
  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);

    try {
      const data = new FormData();
      data.append('image', file);
      const res = await api.post('/uploads', data);
      setForm((current) => ({ ...current, imageUrl: res.data.data.imageUrl }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not upload the image.'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  // 8. Save the form with POST or PATCH
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    // 8.1 Basic checks before calling the backend
    if (!form.name.trim() || !form.category) {
      setError('Product name and category are required.');
      return;
    }
    if (Number(form.costPrice) < 0 || Number(form.salePrice) < 0) {
      setError('Prices cannot be negative.');
      return;
    }
    if (Number(form.currentStock) < 0) {
      setError('Stock cannot be negative.');
      return;
    }

    setSaving(true);

    // 8.2 Build the payload
    const payload = {
      name: form.name.trim(),
      category: form.category,
      imageUrl: form.imageUrl.trim(),
      costPrice: Number(form.costPrice),
      salePrice: Number(form.salePrice),
      currentStock: Number(form.currentStock) || 0,
      note: form.note.trim(),
    };
    if (form.code.trim()) payload.code = form.code.trim();

    try {
      if (editing) {
        // 8.3 Update the product
        await api.patch(`/products/${editing._id}`, payload);
        setSuccess('Product updated.');
      } else {
        // 8.4 Create a new product
        await api.post('/products', payload);
        setSuccess('Product created.');
      }

      // 8.5 Close the form and reload the table
      setFormOpen(false);
      setForm(emptyForm);
      await reloadProducts();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the product.'));
    } finally {
      setSaving(false);
    }
  };

  // 9. Delete the selected product
  const handleDelete = async () => {
    setError('');
    setSuccess('');
    setDeleting(true);

    try {
      await api.delete(`/products/${deleteTarget._id}`);
      setSuccess('Product deleted.');
      setDeleteTarget(null);
      await reloadProducts();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the product.'));
    } finally {
      setDeleting(false);
    }
  };

  // 10. Render the page
  return (
    <div>
      {/* 10.1 Page title and add button */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-sm text-base-content/60">Manage prices, stock, and codes.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            Add product
          </button>
        )}
      </div>

      {/* 10.2 Messages */}
      <SuccessModal open={Boolean(success)} message={success} onClose={() => setSuccess('')} />
      <ErrorModal open={Boolean(error)} message={error} onClose={() => setError('')} />
        {/* 10.3 Search and category filter */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <input
          type="text"
          className="input input-bordered w-full"
          placeholder="Search by name or code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="select select-bordered w-full"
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

      {/* 10.4 Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          No products found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Category</th>
                <th>Cost</th>
                <th>Sale</th>
                <th>Stock</th>
                <th>Status</th>
                {isAdmin && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-10 w-10 rounded-lg border border-base-300 object-cover"
                      />
                      <div>
                        <p className="font-medium">{product.name}</p>
                        {product.note && (
                          <p className="text-xs text-base-content/50">{product.note}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="text-base-content/70">{product.code || '-'}</td>
                  <td className="text-base-content/70">{product.category?.name || '-'}</td>
                  <td>{formatMoney(product.costPrice)}</td>
                  <td className="font-medium">{formatMoney(product.salePrice)}</td>
                  <td>{product.currentStock}</td>
                  <td>
                    {product.currentStock <= 10 ? (
                      <span className="badge badge-warning badge-sm">Low stock</span>
                    ) : (
                      <span className="badge badge-success badge-sm">In stock</span>
                    )}
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => openEdit(product)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => setDeleteTarget(product)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {/* 10.5 Create and edit form modal */}
      {formOpen && (
        <div className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <h3 className="text-lg font-bold">
              {editing ? 'Edit product' : 'New product'}
            </h3>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* 10.5.1 Name and category */}
                <div className="form-control sm:col-span-2">
                  <label className="label" htmlFor="product-name">
                    <span className="label-text">Name</span>
                  </label>
                  <input
                    id="product-name"
                    type="text"
                    className="input input-bordered w-full"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label" htmlFor="product-category">
                    <span className="label-text">Category</span>
                  </label>
                  <select
                    id="product-category"
                    className="select select-bordered w-full"
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                    required
                  >
                    <option value="">Choose a category</option>
                    {categories.map((category) => (
                      <option key={category._id} value={category._id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-control">
                  <label className="label" htmlFor="product-code">
                    <span className="label-text">Code / barcode</span>
                  </label>
                  <input
                    id="product-code"
                    type="text"
                    className="input input-bordered w-full"
                    value={form.code}
                    onChange={(event) => setForm({ ...form, code: event.target.value })}
                  />
                </div>

                {/* 10.5.2 Prices and stock */}
                <div className="form-control">
                  <label className="label" htmlFor="product-cost">
                    <span className="label-text">Cost price</span>
                  </label>
                  <input
                    id="product-cost"
                    type="number"
                    min="0"
                    step="0.01"
                    className="input input-bordered w-full"
                    value={form.costPrice}
                    onChange={(event) => setForm({ ...form, costPrice: event.target.value })}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label" htmlFor="product-sale">
                    <span className="label-text">Sale price</span>
                  </label>
                  <input
                    id="product-sale"
                    type="number"
                    min="0"
                    step="0.01"
                    className="input input-bordered w-full"
                    value={form.salePrice}
                    onChange={(event) => setForm({ ...form, salePrice: event.target.value })}
                    required
                  />
                </div>
                <div className="form-control">
                  <label className="label" htmlFor="product-stock">
                    <span className="label-text">Current stock</span>
                  </label>
                  <input
                    id="product-stock"
                    type="number"
                    min="0"
                    step="1"
                    className="input input-bordered w-full"
                    value={form.currentStock}
                    onChange={(event) => setForm({ ...form, currentStock: event.target.value })}
                  />
                </div>

                <div className="form-control">
                  <label className="label" htmlFor="product-image">
                    <span className="label-text">Image</span>
                  </label>
                  <input
                    id="product-image"
                    type="text"
                    className="input input-bordered w-full"
                    placeholder="/uploads/... or https://..."
                    value={form.imageUrl}
                    onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    className="file-input file-input-bordered mt-2 w-full"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                  {uploading && (
                    <span className="mt-2 flex items-center gap-2 text-sm text-base-content/60">
                      <span className="loading loading-spinner loading-sm"></span>
                      Uploading...
                    </span>
                  )}
                  {form.imageUrl && !uploading && (
                    <ProductImage
                      src={form.imageUrl}
                      alt="Product preview"
                      className="mt-2 h-24 w-24 rounded-lg border border-base-300 object-cover"
                    />
                  )}
                </div>

                {/* 10.5.3 Note */}
                <div className="form-control sm:col-span-2">
                  <label className="label" htmlFor="product-note">
                    <span className="label-text">Note</span>
                  </label>
                  <textarea
                    id="product-note"
                    className="textarea textarea-bordered w-full"
                    rows="2"
                    value={form.note}
                    onChange={(event) => setForm({ ...form, note: event.target.value })}
                  ></textarea>
                </div>
              </div>

              {/* 10.5.4 Buttons */}
              <div className="modal-action">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setFormOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving && <span className="loading loading-spinner loading-sm"></span>}
                  {editing ? 'Save changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
          <button
            type="button"
            className="modal-backdrop"
            onClick={() => setFormOpen(false)}
          >
            close
          </button>
        </div>
      )}

      {/* 10.6 Delete confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete product"
        message={`Delete "${deleteTarget?.name}"? A product that was sold cannot be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}