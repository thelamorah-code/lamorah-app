import { useQuery } from '@tanstack/react-query';
import api from '../api';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  emirate: string;
  isAdmin: boolean;
  createdAt: string;
  _count: {
    orders: number;
    savedAbayas: number;
    reviews: number;
  };
}

export default function Users() {
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/admin/users');
      return response.data as User[];
    }
  });

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Users</h2>
      </div>

      <div className="card">
        {users && users.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Contact</th>
                <th>Emirate</th>
                <th>Saved</th>
                <th>Orders</th>
                <th>Reviews</th>
                <th>Joined</th>
                <th>Role</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name || 'No name'}</td>
                  <td>
                    {user.email && <div>{user.email}</div>}
                    {user.phone && <div>{user.phone}</div>}
                  </td>
                  <td>{user.emirate || '-'}</td>
                  <td>{user._count.savedAbayas}</td>
                  <td>{user._count.orders}</td>
                  <td>{user._count.reviews}</td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge ${user.isAdmin ? 'badge-approved' : 'badge-pending'}`}>
                      {user.isAdmin ? 'Admin' : 'User'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No users found</p>
          </div>
        )}
      </div>
    </div>
  );
}
