// LESSON 3 - STEP 4: Categories page
// PURPOSE: list, create, edit, and delete product categories

// 1. Load React helpers, the API client, auth context, and components
import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import ErrorModal from '../../components/ErrorModal.jsx';
import SuccessModal from '../../components/SuccessModal.jsx';
import { getErrorMessage } from '../../utils/errors.js';

// 2. The empty form used for a new category
const emptyForm = { name: '', note: '' };

// 3. The categories page
export default function CategoryIndex() {
  // 1. State
  // 1.1 The category list
  const [categories, setCategories] = useState([]);
  // 1.2 Page states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  // 1.3 Form modal states
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  // 1.4 Delete states
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // 2. Read the current user to hide admin buttons
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // 3. Load all categories
  const loadCategories = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await api.get('/categories');
      setCategories(res.data.data.categories);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load categories.'));
    } finally {
      setLoading(false);
    }
  };

  // 4. Load once when the page opens
  useEffect(() => {
    loadCategories();
  }, []);

  // 5. Open the form for a new category
  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  // 6. Open the form with an existing category
  const openEdit = (category) => {
    setEditing(category);
    setForm({ name: category.name, note: category.note || '' });
    setFormOpen(true);
  };

  // 7. Save the form with POST or PATCH
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!form.name.trim()) {
      setError('Category name is required.');
      return;
    }

    setSaving(true);

    try {
      if (editing) {
        // 7.1 Update the category
        await api.patch(`/categories/${editing._id}`, {
          name: form.name.trim(),
          note: form.note.trim(),
        });
        setSuccess('Category updated.');
      } else {
        // 7.2 Create a new category
        await api.post('/categories', {
          name: form.name.trim(),
          note: form.note.trim(),
        });
        setSuccess('Category created.');
      }

      // 7.3 Close the form and reload the table
      setFormOpen(false);
      setForm(emptyForm);
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the category.'));
    } finally {
      setSaving(false);
    }
  };

  // 8. Delete the selected category
  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setSuccess('');
    setDeleting(true);

    try {
      await api.delete(`/categories/${deleteTarget._id}`);
      setSuccess('Category deleted.');
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the category.'));
    } finally {
      setDeleting(false);
    }
  };

  // 9. Render the page
  return (
    <div>
      {/* 9.1 Page title and add button */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Categories</h1>
          <p className="text-sm text-base-content/60">Group products into simple sections.</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            Add category
          </button>
        )}
      </div>

      {/* 9.2 Messages */}
      <SuccessModal open={Boolean(success)} message={success} onClose={() => setSuccess('')} />
      <ErrorModal open={Boolean(error)} message={error} onClose={() => setError('')} />

      {/* 9.3 Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          No categories yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Note</th>
                {isAdmin && <th className="text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr key={category._id}>
                  <td className="font-medium">{category.name}</td>
                  <td className="text-base-content/70">{category.note || '-'}</td>
                  {isAdmin && (
                    <td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => openEdit(category)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-error"
                          onClick={() => setDeleteTarget(category)}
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

      {/* 9.4 Create and edit form modal */}
      {formOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="text-lg font-bold">
              {editing ? 'Edit category' : 'New category'}
            </h3>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="form-control">
                <label className="label" htmlFor="category-name">
                  <span className="label-text">Name</span>
                </label>
                <input
                  id="category-name"
                  type="text"
                  className="input input-bordered w-full"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  required
                />
              </div>

              <div className="form-control">
                <label className="label" htmlFor="category-note">
                  <span className="label-text">Note</span>
                </label>
                <textarea
                  id="category-note"
                  className="textarea textarea-bordered w-full"
                  rows="3"
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                ></textarea>
              </div>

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

      {/* 9.5 Delete confirmation */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category"
        message={`Delete "${deleteTarget?.name}"? A category with products cannot be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}