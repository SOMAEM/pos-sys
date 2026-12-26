// LESSON 3 - STEP 4: Protected route wrapper
// PURPOSE: block pages when the user is signed out or has the wrong role

// 1. Load routing helpers and the auth context
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// 2. The wrapper component
export default function ProtectedRoute({ role }) {
  // 1. Read the current user and loading flag
  const { user, loading } = useAuth();

  // 2. Wait while the saved token is being checked
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  // 3. No user means go to the sign-in page
  if (!user) {
    return <Navigate to="/signin" replace />;
  }

  // 4. A required role that does not match sends the user home
  if (role && user.role !== role) {
    return <Navigate to="/" replace />;
  }

  // 5. Render the page inside the protected route
  return <Outlet />;
}