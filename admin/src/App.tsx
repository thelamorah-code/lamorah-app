import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Abayas from './pages/Abayas';
import AbayaForm from './pages/AbayaForm';
import Orders from './pages/Orders';
import Reviews from './pages/Reviews';
import Reports from './pages/Reports';
import Users from './pages/Users';
import ShippingFees from './pages/ShippingFees';
import Categories from './pages/Categories';
import BulkUpload from './pages/BulkUpload';
import DraftQueue from './pages/DraftQueue';
import DraftDetail from './pages/DraftDetail';
import Layout from './components/Layout';
import './App.css';

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('adminToken');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/abayas" element={<Abayas />} />
                    <Route path="/abayas/new" element={<AbayaForm />} />
                    <Route path="/abayas/:id/edit" element={<AbayaForm />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/reviews" element={<Reviews />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/users" element={<Users />} />
                    <Route path="/shipping" element={<ShippingFees />} />
                    <Route path="/categories" element={<Categories />} />
                    <Route path="/bulk-upload" element={<BulkUpload />} />
                    <Route path="/drafts" element={<DraftQueue />} />
                    <Route path="/drafts/:id" element={<DraftDetail />} />
                  </Routes>
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
