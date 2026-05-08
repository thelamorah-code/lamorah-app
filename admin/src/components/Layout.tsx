import { NavLink, useNavigate } from 'react-router-dom';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/login');
  };

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>THE LAMORAH</h1>
          <span>Admin Panel</span>
        </div>
        <ul className="sidebar-nav">
          <li>
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
              Dashboard
            </NavLink>
          </li>
          <li>
            <NavLink to="/abayas" className={({ isActive }) => isActive ? 'active' : ''}>
              Abayas
            </NavLink>
          </li>
          <li>
            <NavLink to="/categories" className={({ isActive }) => isActive ? 'active' : ''}>
              Categories
            </NavLink>
          </li>
          <li>
            <NavLink to="/orders" className={({ isActive }) => isActive ? 'active' : ''}>
              Orders
            </NavLink>
          </li>
          <li>
            <NavLink to="/reviews" className={({ isActive }) => isActive ? 'active' : ''}>
              Reviews
            </NavLink>
          </li>
          <li>
            <NavLink to="/users" className={({ isActive }) => isActive ? 'active' : ''}>
              Users
            </NavLink>
          </li>
          <li>
            <NavLink to="/shipping" className={({ isActive }) => isActive ? 'active' : ''}>
              Shipping Fees
            </NavLink>
          </li>
          <li>
            <NavLink to="/reports" className={({ isActive }) => isActive ? 'active' : ''}>
              Reports
            </NavLink>
          </li>
          <li style={{ borderTop: '1px solid #222', marginTop: 8, paddingTop: 8 }}>
            <NavLink to="/bulk-upload" className={({ isActive }) => isActive ? 'active' : ''}>
              Bulk Upload
            </NavLink>
          </li>
          <li>
            <NavLink to="/drafts" className={({ isActive }) => isActive ? 'active' : ''}>
              Draft Queue
            </NavLink>
          </li>
        </ul>
        <div className="sidebar-footer">
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
