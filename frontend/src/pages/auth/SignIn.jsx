// LESSON 3 - STEP 4: Sign in page
// PURPOSE: let a user sign in with email and password and save the token

// 1. Load React helpers, routing, auth context, and the alert component
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getErrorMessage } from '../../utils/errors.js';
import ErrorModal from '../../components/ErrorModal.jsx';

// 2. The sign-in page
export function SignIn() {
  // 1. State
  // 1.1 Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // 1.2 Error message and loading flag
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 2. Read the auth helpers
  const { user, loading, signin } = useAuth();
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
    setSubmitting(true);

    try {
      // 5.1 Ask the backend to sign in
      await signin(email, password);
      // 5.2 Go to the dashboard on success
      navigate('/');
    } catch (err) {
      // 5.3 Show the backend message, or a safe fallback
      setError(getErrorMessage(err, 'Could not sign in. Please try again.'));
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
            <p className="mt-1 text-sm text-base-content/60">Sign in to continue</p>
          </div>

          {/* 6.2 Error message */}
          <ErrorModal
            open={Boolean(error)}
            title="Sign in failed"
            message={error}
            onClose={() => setError('')}
          />

          {/* 6.3 Sign-in form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="form-control">
              <label className="label" htmlFor="email">
                <span className="label-text">Email</span>
              </label>
              <input
                id="email"
                type="email"
                className="input input-bordered w-full"
                placeholder="admin@mart.com"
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
                placeholder="Your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
              {submitting && <span className="loading loading-spinner loading-sm"></span>}
              Sign in
            </button>
          </form>


          {/* 6.4 Link to create a cashier account */}
          <p className="mt-4 text-center text-sm text-base-content/60">
            New cashier?{' '}
            <Link to="/signup" className="link link-primary">
              Create an account
            </Link>
          </p>

          {/* 6.5 Classroom helper with the seed accounts */}
          <div className="mt-4 rounded-lg bg-base-200 p-3 text-xs text-base-content/70">
            <p className="font-semibold">Default accounts</p>
            <p>Admin: admin@mart.com / admin123</p>
            <p>Cashier: cashier@mart.com / cashier123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
