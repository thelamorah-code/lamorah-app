import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

interface Draft {
  id: string;
  status: string;
  originalImagePath: string;
  aiImagePath?: string;
  approvedImagePath?: string;
  aiSuggestedName?: string;
  name?: string;
  price?: number;
  category?: string;
  aiCategory?: string;
  createdAt: string;
  batch?: { id: string; label?: string };
}

const STATUS_OPTIONS = ['all', 'uploaded', 'processing', 'needs_review', 'approved', 'published', 'failed'];

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    uploaded: '#888', processing: '#f59e0b', ai_ready: '#3b82f6',
    needs_review: '#8b5cf6', approved: '#10b981', published: '#059669', failed: '#ef4444',
  };
  return map[s] || '#888';
};

export default function DraftQueue() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['drafts', statusFilter, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (statusFilter !== 'all') params.append('status', statusFilter);
      const res = await api.get(`/admin/bulk-upload/drafts?${params}`);
      return res.data as { drafts: Draft[]; total: number; page: number };
    },
    refetchInterval: 4000,
  });

  const bulkApproveMutation = useMutation({
    mutationFn: (ids: string[]) => api.post('/admin/bulk-upload/bulk-approve', { draftIds: ids }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['drafts'] }); setSelected([]); },
  });

  const bulkPublishMutation = useMutation({
    mutationFn: (ids: string[]) => api.post('/admin/bulk-upload/bulk-publish', { draftIds: ids }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['drafts'] }); setSelected([]); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/bulk-upload/drafts/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drafts'] }),
  });

  const drafts = data?.drafts || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  const toggleSelect = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleAll = () => {
    setSelected(prev => prev.length === drafts.length ? [] : drafts.map(d => d.id));
  };

  const displayName = (d: Draft) => d.name || d.aiSuggestedName || 'Untitled';
  const displayCategory = (d: Draft) => d.category || d.aiCategory || '—';

  return (
    <div>
      <div className="page-header">
        <h2>Draft Queue <span style={{ fontSize: 16, color: '#888', fontWeight: 400 }}>({total} total)</span></h2>
        <button className="btn btn-primary" onClick={() => navigate('/bulk-upload')}>
          + New Bulk Upload
        </button>
      </div>

      <div className="filters" style={{ marginBottom: 16, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); setSelected([]); }}>
          {STATUS_OPTIONS.map(s => (
            <option key={s} value={s}>{s === 'all' ? 'All Statuses' : s.replace('_', ' ')}</option>
          ))}
        </select>

        {selected.length > 0 && (
          <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
            <span style={{ color: '#888', fontSize: 14, alignSelf: 'center' }}>{selected.length} selected</span>
            <button
              className="btn btn-secondary btn-small"
              onClick={() => bulkApproveMutation.mutate(selected)}
              disabled={bulkApproveMutation.isPending}
            >
              Bulk Approve
            </button>
            <button
              className="btn btn-primary btn-small"
              onClick={() => {
                if (confirm(`Publish ${selected.length} drafts as live listings?`)) {
                  bulkPublishMutation.mutate(selected);
                }
              }}
              disabled={bulkPublishMutation.isPending}
            >
              Bulk Publish
            </button>
          </div>
        )}
      </div>

      <div className="card">
        {isLoading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading drafts...</div>
        ) : drafts.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📋</div>
            <p>No drafts found. <button className="btn btn-primary btn-small" onClick={() => navigate('/bulk-upload')}>Upload images</button></p>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={selected.length === drafts.length && drafts.length > 0} onChange={toggleAll} />
                </th>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Price</th>
                <th>Batch</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map(draft => (
                <tr key={draft.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/drafts/${draft.id}`)}>
                  <td onClick={e => { e.stopPropagation(); toggleSelect(draft.id); }}>
                    <input type="checkbox" checked={selected.includes(draft.id)} onChange={() => {}} />
                  </td>
                  <td>
                    <img
                      src={draft.approvedImagePath || draft.aiImagePath || draft.originalImagePath}
                      alt=""
                      style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 4 }}
                      onError={e => { (e.target as HTMLImageElement).style.opacity = '0.2'; }}
                    />
                  </td>
                  <td style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {displayName(draft)}
                  </td>
                  <td>{displayCategory(draft)}</td>
                  <td>{draft.price ? `AED ${draft.price}` : '—'}</td>
                  <td style={{ color: '#888', fontSize: 13 }}>{draft.batch?.label || '—'}</td>
                  <td>
                    <span style={{
                      display: 'inline-block', padding: '3px 10px', borderRadius: 12,
                      fontSize: 12, fontWeight: 600,
                      background: `${statusColor(draft.status)}22`,
                      color: statusColor(draft.status),
                    }}>
                      {draft.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ color: '#888', fontSize: 13 }}>
                    {new Date(draft.createdAt).toLocaleDateString()}
                  </td>
                  <td onClick={e => e.stopPropagation()}>
                    <div className="actions">
                      <button className="btn btn-secondary btn-small" onClick={() => navigate(`/drafts/${draft.id}`)}>
                        Review
                      </button>
                      <button
                        className="btn btn-danger btn-small"
                        onClick={() => { if (confirm('Delete this draft?')) deleteMutation.mutate(draft.id); }}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: 20 }}>
            <button className="btn btn-secondary btn-small" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ alignSelf: 'center', color: '#888' }}>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-small" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>
    </div>
  );
}
