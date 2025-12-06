import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../api';

interface Review {
  id: string;
  rating: number;
  title: string;
  content: string;
  status: string;
  createdAt: string;
  user: { name: string; email: string };
  abaya: { name: string; images: { url: string }[] };
}

export default function Reviews() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const queryClient = useQueryClient();

  const { data: reviews, isLoading } = useQuery({
    queryKey: ['reviews', statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const response = await api.get(`/admin/reviews?${params}`);
      return response.data as Review[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, adminNote }: { id: string; status: string; adminNote?: string }) =>
      api.patch(`/admin/reviews/${id}`, { status, adminNote }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reviews'] })
  });

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Reviews Moderation</h2>
      </div>

      <div className="filters">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="card">
        {reviews && reviews.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Abaya</th>
                <th>User</th>
                <th>Rating</th>
                <th>Review</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {review.abaya?.images?.[0] && (
                        <img src={review.abaya.images[0].url} alt="" style={{ width: 40, height: 56 }} />
                      )}
                      <span>{review.abaya?.name}</span>
                    </div>
                  </td>
                  <td>{review.user?.name || 'Anonymous'}</td>
                  <td>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</td>
                  <td>
                    {review.title && <strong>{review.title}</strong>}
                    <p style={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {review.content}
                    </p>
                  </td>
                  <td>
                    <span className={`badge badge-${review.status}`}>
                      {review.status}
                    </span>
                  </td>
                  <td>{new Date(review.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="actions">
                      {review.status === 'pending' && (
                        <>
                          <button
                            className="btn btn-success btn-small"
                            onClick={() => updateMutation.mutate({ id: review.id, status: 'approved' })}
                          >
                            Approve
                          </button>
                          <button
                            className="btn btn-danger btn-small"
                            onClick={() => {
                              const note = prompt('Rejection reason (optional):');
                              updateMutation.mutate({ id: review.id, status: 'rejected', adminNote: note || undefined });
                            }}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {review.status === 'approved' && (
                        <button
                          className="btn btn-secondary btn-small"
                          onClick={() => updateMutation.mutate({ id: review.id, status: 'rejected' })}
                        >
                          Unpublish
                        </button>
                      )}
                      {review.status === 'rejected' && (
                        <button
                          className="btn btn-success btn-small"
                          onClick={() => updateMutation.mutate({ id: review.id, status: 'approved' })}
                        >
                          Approve
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No reviews found</p>
          </div>
        )}
      </div>
    </div>
  );
}
