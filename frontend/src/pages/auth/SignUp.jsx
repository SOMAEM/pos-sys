// USER MANAGEMENT - STEP 4: Sign up page
// PURPOSE: let a new cashier create an account with email and password

// 1. Load React helpers, routing, auth context, and the error modal
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../utils/errors.js';
import ErrorModal from '../../components/ErrorModal.jsx';

// 2. The sign-up page
export function SignUp() {
  // 1. State
  // 1.1 Form fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // 1.2 Error message and loading flag
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 2. Read the auth helpers
  const { user, loading, signup } = useAuth();
  const navigate = useNavigate();

  // 3. While the saved token is checked, show a spinner
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  // 4. An already signed-in user goes straight to the dashboard
  if (user) {
    return <Navigate to="/" replace />;
  }

  // 5. Submit the form
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    // 5.1 Check the two passwords match
    if (password !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      // 5.2 Ask the backend to create a cashier account
      await signup(username, email, password);
      // 5.3 Go to the dashboard on success
      navigate('/');
    } catch (err) {
      // 5.4 Show the backend message, or a safe fallback
      setError(getErrorMessage(err, 'Could not create the account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  // 6. Render the page
  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <div className="card w-full max-w-md bg-base-100 shadow-xl">
        <div className="card-body">
          {/* 6.1 Page title */}
          <div className="mb-2 text-center">
            <h1 className="text-3xl font-bold text-primary">Mart POS</h1>
            <p className="mt-1 text-sm text-base-content/60">
              Create a cashier account
            </p>
          </div>

          {/* 6.2 Error message */}
          <ErrorModal
            open={Boolean(error)}
            title="Sign up failed"
            message={error}
            onClose={() => setError('')}
          />

          {/* 6.3 Sign-up form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-control">
              <label className="label" htmlFor="username">
                <span className="label-text">Username</span>
              </label>
              <input
                id="username"
                type="text"
                className="input input-bordered w-full"
                placeholder="cashier2"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </div>

            <div className="form-control">
              <label className="label" htmlFor="email">
                <span className="label-text">Email</span>
              </label>
              <input
                id="email"
                type="email"
                className="input input-bordered w-full"
                placeholder="cashier2@mart.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="form-control">
              <label className="label" htmlFor="password">
                <span className="label-text">Password</span>
              </label>
              <input
                id="password"
                type="password"
                className="input input-bordered w-full"
                placeholder="At least 6 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                required
              />
            </div>

            <div className="form-control">
              <label className="label" htmlFor="confirm-password">
                <span className="label-text">Confirm password</span>
              </label>
              <input
                id="confirm-password"
                type="password"
                className="input input-bordered w-full"
                placeholder="Type the password again"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
              {submitting && <span className="loading loading-spinner loading-sm"></span>}
              Create account
            </button>
          </form>

          {/* 6.4 Note and link back to sign in */}
          <div className="mt-4 rounded-lg bg-base-200 p-3 text-xs text-base-content/70">
            New accounts are always cashiers. An admin can change a role later.
          </div>

          <p className="mt-4 text-center text-sm text-base-content/60">
            Already have an account?{' '}
            <Link to="/signin" className="link link-primary">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}