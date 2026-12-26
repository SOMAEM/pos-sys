// LESSON 3 - STEP 2: Admin layout
// PURPOSE: combine the sidebar, navbar, and page content in one frame

// 1. Load React state and the router outlet
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';

// 2. The layout component
export default function AdminLayout() {
  // 1. State for the mobile sidebar
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // 2. Render the page frame
  return (
    <div className="drawer min-h-screen lg:drawer-open">
      {/* 2.1 Hidden checkbox that controls the mobile sidebar */}
      <input
        id="admin-drawer"
        type="checkbox"
        className="drawer-toggle"
        checked={sidebarOpen}
        onChange={(event) => setSidebarOpen(event.target.checked)}
      />

      {/* 2.2 Main content column */}
      <div className="drawer-content flex min-h-screen flex-col bg-base-200">
        {/* 2.2.1 Navbar with the mobile menu button */}
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        {/* 2.2.2 Page content */}
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* 2.3 Sidebar column */}
      <div className="drawer-side z-40">
        <label htmlFor="admin-drawer" aria-label="Close menu" className="drawer-overlay"></label>
        <Sidebar onNavigate={() => setSidebarOpen(false)} />
      </div>
    </div>
  );
}