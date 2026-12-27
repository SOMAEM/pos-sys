// LESSON 3 - STEP 2: Sidebar
// PURPOSE: show the main navigation links and hide admin-only links from cashiers

// 1. Load routing helpers and the auth context
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

// 2. The sidebar component
export default function Sidebar({ onNavigate }) {
  // 1. Read the current user
  const { user } = useAuth();

  // 2. Build the link list (Reports is admin only)
  const links = [
    { to: '/', label: 'Dashboard' },
    { to: '/categories', label: 'Categories' },
    { to: '/products', label: 'Products' },
    { to: '/sales', label: 'Sales' },
  ];

  if (user?.role === 'admin') {
    links.push({ to: '/inventory', label: 'Inventory' });
    links.push({ to: '/suppliers', label: 'Suppliers' });
    links.push({ to: '/purchases', label: 'Purchases' });
    links.push({ to: '/reports', label: 'Reports' });
    links.push({ to: '/users', label: 'Users' });
  }

  // 3. Render the sidebar
  return (
    <aside className="flex min-h-full w-64 flex-col border-r border-base-300 bg-base-100">
      {/* 3.1 Brand */}
      <div className="border-b border-base-300 px-5 py-5">
        <p className="text-xl font-bold text-primary">Mart POS</p>
        <p className="text-xs text-base-content/60">Mini-market system</p>
      </div>

      {/* 3.2 Navigation links */}
      <nav className="flex-1 p-3">
        <ul className="menu w-full gap-1">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink
                to={link.to}
                end={link.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  isActive ? 'active font-semibold' : ''
                }
              >
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* 3.3 Small footer note */}
      <div className="border-t border-base-300 p-4 text-xs text-base-content/50">
        Mart POS - Lesson 3
      </div>
    </aside>
  );
}