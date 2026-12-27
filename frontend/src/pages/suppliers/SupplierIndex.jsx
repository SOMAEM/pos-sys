import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import ErrorModal from '../../components/ErrorModal.jsx';
import SuccessModal from '../../components/SuccessModal.jsx';
import { getErrorMessage } from '../../utils/errors.js';

const emptyForm = {
  businessName: '',
  name: '',
  phone: '',
  address: '',
  note: '',
};

export default function SupplierIndex() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSuppliers = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await api.get('/suppliers');
      setSuppliers(res.data.data.suppliers);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load suppliers.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setForm({
      businessName: supplier.businessName || '',
      name: supplier.name || '',
      phone: supplier.phone || '',
      address: supplier.address || '',
      note: supplier.note || '',
    });
    setFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const payload = {
      businessName: form.businessName.trim(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      note: form.note.trim(),
    };

    if (!payload.businessName) {
      setError('Business name is required.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await api.put(`/suppliers/${editing._id}`, payload);
        setSuccess('Supplier updated.');
      } else {
        await api.post('/suppliers', payload);
        setSuccess('Supplier created.');
      }

      setFormOpen(false);
      setForm(emptyForm);
      await loadSuppliers();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the supplier.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setSuccess('');
    setDeleting(true);

    try {
      await api.delete(`/suppliers/${deleteTarget._id}`);
      setSuccess('Supplier deleted.');
      setDeleteTarget(null);
      await loadSuppliers();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not delete the supplier.'));
    } finally {
      setDeleting(false);
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredSuppliers = suppliers.filter((supplier) =>
    [supplier.businessName, supplier.name, supplier.phone, supplier.address]
      .some((value) => value?.toLowerCase().includes(normalizedSearch))
  );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Suppliers</h1>
          <p className="text-sm text-base-content/60">
            Manage supplier contacts and business details.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          Add supplier
        </button>
      </div>

      <SuccessModal open={Boolean(success)} message={success} onClose={() => setSuccess('')} />
      <ErrorModal open={Boolean(error)} message={error} onClose={() => setError('')} />

      <div className="mb-4 max-w-md">
        <input
          type="search"
          className="input input-bordered w-full"
          placeholder="Search suppliers"
          aria-label="Search suppliers"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          {normalizedSearch ? 'No suppliers match your search.' : 'No suppliers yet.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Business name</th>
                <th>Contact person</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Note</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier._id}>
                  <td className="font-medium">{supplier.businessName}</td>
                  <td>{supplier.name || '-'}</td>
                  <td>{supplier.phone || '-'}</td>
                  <td>{supplier.address || '-'}</td>
                  <td>{supplier.note || '-'}</td>
                  <td>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => openEdit(supplier)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs text-error"
                        onClick={() => setDeleteTarget(supplier)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h2 className="text-lg font-bold">
              {editing ? 'Edit supplier' : 'New supplier'}
            </h2>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <label className="form-control">
                <span className="label-text mb-1">Business name</span>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={form.businessName}
                  onChange={(event) =>
                    setForm({ ...form, businessName: event.target.value })
                  }
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Contact person</span>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Phone</span>
                <input
                  type="tel"
                  className="input input-bordered w-full"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Address</span>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Note</span>
                <textarea
                  className="textarea textarea-bordered w-full"
                  rows="2"
                  value={form.note}
                  onChange={(event) => setForm({ ...form, note: event.target.value })}
                ></textarea>
              </label>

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
            onClick={() => !saving && setFormOpen(false)}
          >
            close
          </button>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete supplier"
        message={`Delete "${deleteTarget?.businessName}"?`}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
