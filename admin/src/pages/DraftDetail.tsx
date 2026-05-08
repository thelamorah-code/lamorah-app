import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

const CATEGORIES = ['Everyday', 'Occasion', 'Travel', 'Couture'];

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    uploaded: '#888', processing: '#f59e0b', ai_ready: '#3b82f6',
    needs_review: '#8b5cf6', approved: '#10b981', published: '#059669', failed: '#ef4444',
  };
  return map[s] || '#888';
};

export default function DraftDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: draft, isLoading } = useQuery({
    queryKey: ['draft', id],
    queryFn: async () => {
      const res = await api.get(`/admin/bulk-upload/drafts/${id}`);
      return res.data;
    },
  });

  const [form, setForm] = useState({
    name: '', price: '', category: 'Everyday', brand: 'THE LAMORAH',
    material: '', fabric: '', style: '', colors: '', adminNotes: '',
    aiSuggestedName: '', aiColor: '', aiFabric: '', aiStyle: '', aiCut: '',
    aiSleeveType: '', aiOccasion: '', aiEmbroideryLevel: '', aiOpenClosed: '',
    aiLuxuryLevel: '', aiDescription: '', aiCategory: '',
  });
  const [chosenImage, setChosenImage] = useState<'original' | 'ai'>('original');
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    if (draft) {
      setForm({
        name: draft.name || '',
        price: draft.price ? String(draft.price) : '',
        category: draft.category || draft.aiCategory || 'Everyday',
        brand: draft.brand || 'THE LAMORAH',
        material: draft.material || draft.aiFabric || '',
        fabric: draft.fabric || draft.aiFabric || '',
        style: draft.style || draft.aiStyle || '',
        colors: draft.colors?.join(', ') || draft.aiColor || '',
        adminNotes: draft.adminNotes || '',
        aiSuggestedName: draft.aiSuggestedName || '',
        aiColor: draft.aiColor || '',
        aiFabric: draft.aiFabric || '',
        aiStyle: draft.aiStyle || '',
        aiCut: draft.aiCut || '',
        aiSleeveType: draft.aiSleeveType || '',
        aiOccasion: draft.aiOccasion || '',
        aiEmbroideryLevel: draft.aiEmbroideryLevel || '',
        aiOpenClosed: draft.aiOpenClosed || '',
        aiLuxuryLevel: draft.aiLuxuryLevel || '',
        aiDescription: draft.aiDescription || '',
        aiCategory: draft.aiCategory || '',
      });
      if (draft.approvedImagePath === draft.aiImagePath && draft.aiImagePath) {
        setChosenImage('ai');
      }
    }
  }, [draft]);

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.patch(`/admin/bulk-upload/drafts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['draft', id] });
      setSaveMsg('Saved ✓');
      setTimeout(() => setSaveMsg(''), 2000);
    },
  });

  const processMutation = useMutation({
    mutationFn: () => api.post(`/admin/bulk-upload/drafts/${id}/process`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['draft', id] }),
  });

  const approveImageMutation = useMutation({
    mutationFn: (choice: 'original' | 'ai') =>
      api.post(`/admin/bulk-upload/drafts/${id}/approve-image`, { imageChoice: choice }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['draft', id] }),
  });

  const approveMutation = useMutation({
    mutationFn: () => api.patch(`/admin/bulk-upload/drafts/${id}`, { status: 'approved' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['draft', id] }),
  });

  const publishMutation = useMutation({
    mutationFn: () => api.post(`/admin/bulk-upload/drafts/${id}/publish`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['draft', id] }),
  });

  const retryMutation = useMutation({
    mutationFn: () => api.post(`/admin/bulk-upload/drafts/${id}/retry`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['draft', id] }),
  });

  const handleSave = () => {
    saveMutation.mutate({
      name: form.name || undefined,
      price: form.price ? parseFloat(form.price) : undefined,
      category: form.category,
      brand: form.brand,
      material: form.material,
      fabric: form.fabric,
      style: form.style,
      colors: form.colors ? form.colors.split(',').map(c => c.trim()).filter(Boolean) : [],
      adminNotes: form.adminNotes,
      aiDescription: form.aiDescription,
      aiSuggestedName: form.aiSuggestedName,
      aiColor: form.aiColor,
      aiFabric: form.aiFabric,
      aiStyle: form.aiStyle,
      aiCut: form.aiCut,
      aiSleeveType: form.aiSleeveType,
      aiOccasion: form.aiOccasion,
      aiEmbroideryLevel: form.aiEmbroideryLevel,
      aiOpenClosed: form.aiOpenClosed,
      aiLuxuryLevel: form.aiLuxuryLevel,
      aiCategory: form.aiCategory,
    });
  };

  const handleChooseImage = (choice: 'original' | 'ai') => {
    setChosenImage(choice);
    approveImageMutation.mutate(choice);
  };

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;
  if (!draft) return <div style={{ padding: 40, textAlign: 'center', color: '#ef4444' }}>Draft not found</div>;

  const isProcessed = !['uploaded', 'processing', 'failed'].includes(draft.status);
  const canPublish = ['approved', 'needs_review', 'ai_ready'].includes(draft.status);

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-secondary btn-small" onClick={() => navigate('/drafts')}>← Back</button>
          <h2 style={{ margin: 0 }}>Review Draft</h2>
          <span style={{
            padding: '4px 12px', borderRadius: 12, fontSize: 13, fontWeight: 600,
            background: `${statusColor(draft.status)}22`, color: statusColor(draft.status),
          }}>
            {draft.status.replace('_', ' ')}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {draft.status === 'failed' && (
            <button className="btn btn-secondary" onClick={() => retryMutation.mutate()} disabled={retryMutation.isPending}>
              ↻ Reset & Retry
            </button>
          )}
          {draft.status === 'uploaded' && (
            <button className="btn btn-secondary" onClick={() => processMutation.mutate()} disabled={processMutation.isPending}>
              {processMutation.isPending ? 'Processing...' : '⚡ Run AI'}
            </button>
          )}
          {canPublish && draft.status !== 'approved' && (
            <button className="btn btn-secondary" onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
              ✓ Approve
            </button>
          )}
          {draft.status === 'approved' && (
            <button
              className="btn btn-primary"
              onClick={() => { if (confirm('Publish this as a live listing?')) publishMutation.mutate(); }}
              disabled={publishMutation.isPending}
            >
              {publishMutation.isPending ? 'Publishing...' : '🚀 Publish Live'}
            </button>
          )}
          {draft.status === 'published' && (
            <span style={{ color: '#10b981', fontWeight: 600, alignSelf: 'center' }}>✓ Live on feed</span>
          )}
        </div>
      </div>

      {draft.aiError && (
        <div style={{ background: '#ef444422', border: '1px solid #ef4444', borderRadius: 8, padding: 16, marginBottom: 16, color: '#ef4444' }}>
          <strong>AI Error:</strong> {draft.aiError}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 24 }}>
        {/* Left: Images */}
        <div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Images</h3>

            <div style={{ marginBottom: 16 }}>
              <div style={{ color: '#888', fontSize: 13, marginBottom: 8 }}>Original Image</div>
              <div
                style={{
                  border: chosenImage === 'original' ? '2px solid #d4af37' : '2px solid #333',
                  borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                }}
                onClick={() => handleChooseImage('original')}
              >
                <img src={draft.originalImagePath} alt="Original" style={{ width: '100%', display: 'block' }}
                  onError={e => { (e.target as HTMLImageElement).alt = 'Image not found'; }} />
              </div>
              {chosenImage === 'original' && (
                <div style={{ textAlign: 'center', color: '#d4af37', fontSize: 13, marginTop: 6 }}>✓ Selected</div>
              )}
            </div>

            {draft.aiImagePath && (
              <div>
                <div style={{ color: '#888', fontSize: 13, marginBottom: 8 }}>AI Enhanced Image</div>
                <div
                  style={{
                    border: chosenImage === 'ai' ? '2px solid #d4af37' : '2px solid #333',
                    borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                  }}
                  onClick={() => handleChooseImage('ai')}
                >
                  <img src={draft.aiImagePath} alt="AI Enhanced" style={{ width: '100%', display: 'block' }} />
                </div>
                {chosenImage === 'ai' && (
                  <div style={{ textAlign: 'center', color: '#d4af37', fontSize: 13, marginTop: 6 }}>✓ Selected</div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Form */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Admin Fields */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Listing Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Title</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder={form.aiSuggestedName || 'Enter title...'}
                />
              </div>
              <div className="form-group">
                <label>Brand / Seller</label>
                <input type="text" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Price (AED)</label>
                <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0" />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Material</label>
                <input type="text" value={form.material} onChange={e => setForm({ ...form, material: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Fabric</label>
                <input type="text" value={form.fabric} onChange={e => setForm({ ...form, fabric: e.target.value })} />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Style</label>
                <input type="text" value={form.style} onChange={e => setForm({ ...form, style: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Colors (comma-separated)</label>
                <input type="text" value={form.colors} onChange={e => setForm({ ...form, colors: e.target.value })} placeholder="Black, Navy" />
              </div>
            </div>
            <div className="form-group">
              <label>Admin Notes</label>
              <textarea value={form.adminNotes} onChange={e => setForm({ ...form, adminNotes: e.target.value })} rows={2} />
            </div>
          </div>

          {/* AI Tags */}
          {isProcessed && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>AI Suggested Tags <span style={{ fontSize: 13, color: '#888', fontWeight: 400 }}>(editable)</span></h3>
              <div className="form-row">
                <div className="form-group">
                  <label>AI Name</label>
                  <input type="text" value={form.aiSuggestedName} onChange={e => setForm({ ...form, aiSuggestedName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Color</label>
                  <input type="text" value={form.aiColor} onChange={e => setForm({ ...form, aiColor: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Fabric</label>
                  <input type="text" value={form.aiFabric} onChange={e => setForm({ ...form, aiFabric: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Style</label>
                  <input type="text" value={form.aiStyle} onChange={e => setForm({ ...form, aiStyle: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Cut</label>
                  <input type="text" value={form.aiCut} onChange={e => setForm({ ...form, aiCut: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Sleeve Type</label>
                  <input type="text" value={form.aiSleeveType} onChange={e => setForm({ ...form, aiSleeveType: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Occasion</label>
                  <input type="text" value={form.aiOccasion} onChange={e => setForm({ ...form, aiOccasion: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <input type="text" value={form.aiCategory} onChange={e => setForm({ ...form, aiCategory: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Embroidery Level</label>
                  <input type="text" value={form.aiEmbroideryLevel} onChange={e => setForm({ ...form, aiEmbroideryLevel: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Open / Closed</label>
                  <input type="text" value={form.aiOpenClosed} onChange={e => setForm({ ...form, aiOpenClosed: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <label>Luxury Level</label>
                <input type="text" value={form.aiLuxuryLevel} onChange={e => setForm({ ...form, aiLuxuryLevel: e.target.value })} />
              </div>
              <div className="form-group">
                <label>AI Description</label>
                <textarea value={form.aiDescription} onChange={e => setForm({ ...form, aiDescription: e.target.value })} rows={3} />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
            {saveMsg && <span style={{ color: '#10b981', alignSelf: 'center' }}>{saveMsg}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
