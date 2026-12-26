// LESSON 3 - STEP 2: Navbar
// PURPOSE: show the current user, role badge, and sign-out button

// 1. Load routing helpers and the auth context
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

// 2. The navbar component
export default function Navbar({ onMenuClick }) {
  // 1. Read the user and sign-out helper
  const { user, signout } = useAuth();

  // 2. Prepare navigation
  const navigate = useNavigate();

  // 3. Sign out and go back to the sign-in page
  const handleSignout = async () => {
    await signout();
    navigate('/signin');
  };

  // 4. Render the navbar
  return (
    <header className="navbar border-b border-base-300 bg-base-100 px-3 md:px-5">
      {/* 4.1 Mobile menu button */}
      <div className="flex-none lg:hidden">
        <button
          type="button"
          className="btn btn-square btn-ghost"
          aria-label="Open menu"
          onClick={onMenuClick}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>

      {/* 4.2 Page brand on small screens */}
      <div className="flex-1 px-2">
        <span className="text-lg font-bold lg:hidden">Mart POS</span>
      </div>

      {/* 4.3 User information and sign out */}
      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold">{user?.username}</p>
          <p className="text-xs text-base-content/60">{user?.email}</p>
        </div>

        <span
          className={`badge ${
            user?.role === 'admin' ? 'badge-primary' : 'badge-neutral'
          }`}
        >
          {user?.role ?? 'user'}
        </span>

        <button type="button" className="btn btn-outline btn-sm" onClick={handleSignout}>
          Sign out
        </button>
      </div>
    </header>
  );
}