import './App.css'
import { AuthProvider } from './context/AuthContext'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SignIn } from './pages/auth/SignIn';
import {SignUp} from './pages/auth/SignUp';
import { Dashboard } from './pages/dashboard/Dashboard';
import ProtectedRoute from './components/protectedRoute';
import AdminLayout from './components/Layout/AdminLayout';
import CategoryIndex from './pages/categories/CategoriesIndex';
import ProductIndex from './pages/products/productIndex';
import SaleIndex from './pages/sales/SaleIndex';
import SaleCreate from './pages/sales/SaleCreate';
import SaleDetail from './pages/sales/SaleDetail';
import SupplierIndex from './pages/suppliers/SupplierIndex';
import PurchaseIndex from './pages/purchases/PurchaseIndex';
import PurchaseCreate from './pages/purchases/PurchaseCreate';
import ReportsIndex from './pages/reports/ReportsIndex';
import InventoryIndex from './pages/inventory/InventoryIndex';
import UserIndex from './pages/users/UserIndex';
function App() {
  return (
    <AuthProvider>
  <BrowserRouter>
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />

      {/* <Route index element={<Dashboard />} />
       <Route index element={<ProtectedRoute />} /> */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="categories" element={<CategoryIndex />} />
          <Route path="products" element={<ProductIndex />} />
          <Route path="sales/new" element={<SaleCreate />} />
          <Route path="sales/:id" element={<SaleDetail />} />
          <Route path="sales" element={<SaleIndex />} />
          
          <Route element={<ProtectedRoute role="admin" />}>
            <Route path="inventory" element={<InventoryIndex />} />
            <Route path="users" element={<UserIndex />} />
            <Route path="suppliers" element={<SupplierIndex />} />
            <Route path="purchases" element={<PurchaseIndex />} />
            <Route path="purchases/new" element={<PurchaseCreate />} />
            <Route path="reports" element={<ReportsIndex />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </BrowserRouter>
</AuthProvider>
  )
}

export default App
