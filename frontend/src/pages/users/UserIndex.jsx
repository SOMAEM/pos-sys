import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axios.js';
import ErrorModal from '../../components/ErrorModal.jsx';
import SuccessModal from '../../components/SuccessModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate } from '../../utils/format.js';
import { getErrorMessage } from '../../utils/errors.js';

const emptyForm = { username: '', email: '', role: 'cashier' };
const emptyCreateForm = { username: '', email: '', password: '', role: 'cashier' };

export default function UserIndex() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      try {
        const response = await api.get('/users');
        if (active) setUsers(response.data.data.users);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load users.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUsers();
    return () => {
      active = false;
    };
  }, []);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !query ||
        [user.username, user.email]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query));
      const matchesRole = !roleFilter || user.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const openEdit = (user) => {
    setEditingUser(user);
    setForm({
      username: user.username || '',
      email: user.email || '',
      role: user.role || 'cashier',
    });
  };

  const closeEdit = () => {
    if (saving) return;
    setEditingUser(null);
    setForm(emptyForm);
  };

  const openCreate = () => {
    setCreateForm(emptyCreateForm);
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (saving) return;
    setCreateOpen(false);
    setCreateForm(emptyCreateForm);
  };

  const handleCreateSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const response = await api.post('/users', {
        username: createForm.username.trim(),
        email: createForm.email.trim(),
        password: createForm.password,
        role: createForm.role,
      });
      const createdUser = response.data.data.user;
      setUsers((current) => [createdUser, ...current]);
      setCreateOpen(false);
      setCreateForm(emptyCreateForm);
      setSuccess('User created.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create the user.'));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editingUser) return;

    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const response = await api.put(`/users/${editingUser._id}`, {
        username: form.username.trim(),
        email: form.email.trim(),
        role: form.role,
      });
      const updatedUser = response.data.data.user;
      setUsers((current) =>
        current.map((user) => (user._id === updatedUser._id ? updatedUser : user))
      );
      setEditingUser(null);
      setForm(emptyForm);
      setSuccess('User updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the user.'));
    } finally {
      setSaving(false);
    }
  };

  const adminCount = users.filter((user) => user.role === 'admin').length;
  const cashierCount = users.filter((user) => user.role === 'cashier').length;
  const editingSelf = editingUser?._id === currentUser?._id;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-base-content/60">
            Manage staff accounts and access roles.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={openCreate}
        >
          Create user
        </button>
      </div>

      <ErrorModal
        open={Boolean(error)}
        message={error}
        onClose={() => setError('')}
      />
      <SuccessModal
        open={Boolean(success)}
        message={success}
        onClose={() => setSuccess('')}
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-4">
            <p className="text-sm text-base-content/60">Administrators</p>
            <p className="text-2xl font-bold">{adminCount}</p>
          </div>
        </div>
        <div className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-4">
            <p className="text-sm text-base-content/60">Cashiers</p>
            <p className="text-2xl font-bold">{cashierCount}</p>
          </div>
        </div>
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-3">
        <input
          type="search"
          className="input input-bordered w-full sm:col-span-2"
          placeholder="Search username or email"
          aria-label="Search users"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="select select-bordered w-full"
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(event) => setRoleFilter(event.target.value)}
        >
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="cashier">Cashier</option>
        </select>
      </div>

      <p className="mb-3 text-sm text-base-content/60">
        Showing {filteredUsers.length} of {users.length} users
      </p>

      {loading ? (
        <div className="flex justify-center py-12">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="rounded-lg border border-dashed border-base-300 bg-base-100 p-8 text-center text-base-content/60">
          {users.length ? 'No users match these filters.' : 'No users found.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
          <table className="table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user._id}>
                  <td className="font-medium">{user.username}</td>
                  <td>{user.email}</td>
                  <td>
                    <span
                      className={`badge badge-sm ${
                        user.role === 'admin' ? 'badge-primary' : 'badge-ghost'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      onClick={() => openEdit(user)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editingUser && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h2 className="text-lg font-bold">Edit user</h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              <label className="form-control">
                <span className="label-text mb-1">Username</span>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={form.username}
                  onChange={(event) =>
                    setForm({ ...form, username: event.target.value })
                  }
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Email</span>
                <input
                  type="email"
                  className="input input-bordered w-full"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Role</span>
                <select
                  className="select select-bordered w-full"
                  value={form.role}
                  onChange={(event) => setForm({ ...form, role: event.target.value })}
                  disabled={editingSelf}
                >
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
                {editingSelf && (
                  <span className="mt-1 text-xs text-base-content/60">
                    You cannot change your own admin role.
                  </span>
                )}
              </label>

              <div className="modal-action">
                <button
                  type="button"
                  className="btn"
                  onClick={closeEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving && <span className="loading loading-spinner loading-sm"></span>}
                  Save changes
                </button>
              </div>
            </form>
          </div>
          <button
            type="button"
            className="modal-backdrop"
            onClick={closeEdit}
            disabled={saving}
          >
            close
          </button>
        </div>
      )}

      {createOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h2 className="text-lg font-bold">Create user</h2>
            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3">
              <label className="form-control">
                <span className="label-text mb-1">Username</span>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={createForm.username}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, username: event.target.value })
                  }
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Email</span>
                <input
                  type="email"
                  className="input input-bordered w-full"
                  value={createForm.email}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, email: event.target.value })
                  }
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Password</span>
                <input
                  type="password"
                  className="input input-bordered w-full"
                  value={createForm.password}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, password: event.target.value })
                  }
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
              </label>
              <label className="form-control">
                <span className="label-text mb-1">Role</span>
                <select
                  className="select select-bordered w-full"
                  value={createForm.role}
                  onChange={(event) =>
                    setCreateForm({ ...createForm, role: event.target.value })
                  }
                >
                  <option value="cashier">Cashier</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <div className="modal-action">
                <button
                  type="button"
                  className="btn"
                  onClick={closeCreate}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving && <span className="loading loading-spinner loading-sm"></span>}
                  Create user
                </button>
              </div>
            </form>
          </div>
          <button
            type="button"
            className="modal-backdrop"
            onClick={closeCreate}
            disabled={saving}
          >
            close
          </button>
        </div>
      )}
    </div>
  );
}
