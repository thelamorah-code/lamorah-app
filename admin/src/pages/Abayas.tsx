import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import api from '../api';

interface Abaya {
  id: string;
  name: string;
  category: string;
  price: number;
  isActive: boolean;
  isMostLiked: boolean;
  isMostSaved: boolean;
  isMostGifted: boolean;
  saves: number;
  swipeCountRight: number;
  purchases: number;
  sizes: string[];
  images: { url: string; isPrimary: boolean }[];
}

export default function Abayas() {
  const [filter, setFilter] = useState<'all' | 'active' | 'hidden'>('all');
  const [category, setCategory] = useState('');
  const queryClient = useQueryClient();

  const { data: abayas, isLoading } = useQuery({
    queryKey: ['abayas', filter, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filter === 'active') params.append('active', 'true');
      if (filter === 'hidden') params.append('active', 'false');
      if (category) params.append('category', category);
      const response = await api.get(`/admin/abayas?${params}`);
      return response.data as Abaya[];
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/abayas/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['abayas'] })
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/admin/abayas/${id}`, { isActive: String(!isActive) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['abayas'] })
  });

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Abayas</h2>
        <Link to="/abayas/new" className="btn btn-primary">Add New Abaya</Link>
      </div>

      <div className="filters">
        <select value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All Categories</option>
          <option value="Everyday">Everyday</option>
          <option value="Occasion">Occasion</option>
          <option value="Travel">Travel</option>
          <option value="Couture">Couture</option>
        </select>
      </div>

      <div className="card">
        {abayas && abayas.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Sizes</th>
                <th>Stats</th>
                <th>Badges</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {abayas.map((abaya) => (
                <tr key={abaya.id}>
                  <td>
                    {abaya.images?.[0] ? (
                      <img src={abaya.images[0].url} alt={abaya.name} />
                    ) : (
                      <div style={{ width: 50, height: 70, background: '#eee', borderRadius: 4 }} />
                    )}
                  </td>
                  <td>{abaya.name}</td>
                  <td>{abaya.category}</td>
                  <td>AED {abaya.price}</td>
                  <td>
                    <small>{abaya.sizes?.join(', ') || 'S, M, L, XL'}</small>
                  </td>
                  <td>
                    <small>
                      Likes: {abaya.swipeCountRight}<br />
                      Saves: {abaya.saves}<br />
                      Sales: {abaya.purchases}
                    </small>
                  </td>
                  <td>
                    {abaya.isMostLiked && <span className="badge badge-approved">Most Liked</span>}
                    {abaya.isMostSaved && <span className="badge badge-approved">Most Saved</span>}
                    {abaya.isMostGifted && <span className="badge badge-approved">Most Gifted</span>}
                  </td>
                  <td>
                    <span className={`badge ${abaya.isActive ? 'badge-approved' : 'badge-rejected'}`}>
                      {abaya.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td>
                    <div className="actions">
                      <Link to={`/abayas/${abaya.id}/edit`} className="btn btn-secondary btn-small">
                        Edit
                      </Link>
                      <button
                        className={`btn btn-small ${abaya.isActive ? 'btn-secondary' : 'btn-success'}`}
                        onClick={() => toggleMutation.mutate({ id: abaya.id, isActive: abaya.isActive })}
                      >
                        {abaya.isActive ? 'Hide' : 'Show'}
                      </button>
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => {
                          if (confirm('Delete this abaya?')) {
                            deleteMutation.mutate(abaya.id);
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No abayas found</p>
          </div>
        )}
      </div>
    </div>
  );
}
