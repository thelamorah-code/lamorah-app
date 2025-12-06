import { useQuery } from '@tanstack/react-query';
import api from '../api';

export default function Dashboard() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ['overview'],
    queryFn: async () => {
      const response = await api.get('/reports/overview');
      return response.data;
    }
  });

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard</h2>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <h3>{overview?.totalAbayas || 0}</h3>
          <p>Total Abayas</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.activeAbayas || 0}</h3>
          <p>Active Abayas</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.totalUsers || 0}</h3>
          <p>Total Users</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.totalOrders || 0}</h3>
          <p>Total Orders</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.pendingOrders || 0}</h3>
          <p>Pending Orders</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.pendingReviews || 0}</h3>
          <p>Pending Reviews</p>
        </div>
        <div className="stat-card">
          <h3>AED {overview?.totalRevenue?.toLocaleString() || 0}</h3>
          <p>Total Revenue</p>
        </div>
        <div className="stat-card">
          <h3>{overview?.recentOrders || 0}</h3>
          <p>Orders (30 days)</p>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '20px' }}>Quick Actions</h3>
        <div style={{ display: 'flex', gap: '10px' }}>
          <a href="/abayas/new" className="btn btn-primary">Add New Abaya</a>
          <a href="/orders" className="btn btn-secondary">View Orders</a>
          <a href="/reviews" className="btn btn-secondary">Moderate Reviews</a>
        </div>
      </div>
    </div>
  );
}
