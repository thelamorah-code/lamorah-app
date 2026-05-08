import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

interface DraftResult {
  id: string;
  originalImagePath: string;
  status: string;
}

interface BatchResult {
  id: string;
  label: string;
  totalCount: number;
}

export default function BulkUpload() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [label, setLabel] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [batch, setBatch] = useState<BatchResult | null>(null);
  const [drafts, setDrafts] = useState<DraftResult[]>([]);
  const [processingAll, setProcessingAll] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [error, setError] = useState('');
  const [defaultMode, setDefaultMode] = useState('clean_product_image');

const MODES = [
  { id: 'clean_product_image',      icon: '✨', label: 'Clean Product Image',          desc: 'Remove overlays & text. Clean or white background. Keep abaya as-is.' },
  { id: 'faceless_model_lifestyle', icon: '🌿', label: 'Faceless Model – Lifestyle',   desc: 'Modest faceless model in a Gulf/UAE lifestyle setting. No face shown.' },
  { id: 'luxury_flatlay',           icon: '🖼️', label: 'Luxury Flat Lay',              desc: 'Top-down artistic flat lay on a marble or gold-toned surface with props.' },
  { id: 'mannequin_ecommerce',      icon: '🪆', label: 'Mannequin – Ecommerce',        desc: 'White mannequin on pure white background. Full garment clearly visible.' },
  { id: 'original_only',            icon: '🔒', label: 'Original Only – No AI',        desc: 'Skip AI enhancement. Publish the original uploaded image after review.' },
];

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    setSelectedFiles(prev => [...prev, ...files]);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setSelectedFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const removeFile = (idx: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== idx));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setError('');
    setUploadProgress(10);

    try {
      const formData = new FormData();
      selectedFiles.forEach(f => formData.append('images', f));
      if (label) formData.append('label', label);
      formData.append('defaultEnhancementMode', defaultMode);

      setUploadProgress(40);
      const res = await api.post('/admin/bulk-upload/images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setUploadProgress(40 + Math.round((e.loaded / e.total) * 50));
        },
      });
      setUploadProgress(100);
      setBatch(res.data.batch);
      setDrafts(res.data.drafts);
      setSelectedFiles([]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleProcessAll = async () => {
    if (!batch) return;
    setProcessingAll(true);
    setProcessedCount(0);
    setError('');

    try {
      await api.post(`/admin/bulk-upload/batches/${batch.id}/process-all`);

      let done = false;
      let attempts = 0;
      while (!done && attempts < 30) {
        await new Promise(r => setTimeout(r, 1500));
        attempts++;
        const res = await api.get(`/admin/bulk-upload/drafts?batchId=${batch.id}&limit=50`);
        const all: DraftResult[] = res.data.drafts;
        setDrafts(all);
        const stillProcessing = all.filter(d => d.status === 'uploaded' || d.status === 'processing');
        setProcessedCount(all.filter(d => d.status !== 'uploaded' && d.status !== 'processing').length);
        if (stillProcessing.length === 0) done = true;
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Processing failed');
    } finally {
      setProcessingAll(false);
    }
  };

  const statusColor = (s: string) => {
    const map: Record<string, string> = {
      uploaded: '#888',
      processing: '#f59e0b',
      ai_ready: '#3b82f6',
      needs_review: '#8b5cf6',
      approved: '#10b981',
      published: '#059669',
      failed: '#ef4444',
    };
    return map[s] || '#888';
  };

  return (
    <div>
      <div className="page-header">
        <h2>Bulk Upload</h2>
        {batch && (
          <button className="btn btn-secondary" onClick={() => navigate('/drafts')}>
            View Draft Queue →
          </button>
        )}
      </div>

      {!batch && (
        <div className="card">
          <div className="form-group">
            <label>Batch Label (optional)</label>
            <input
              type="text"
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder="e.g. Winter Collection Dec 2025"
            />
          </div>

          {/* Enhancement Mode Selector */}
          <div className="form-group" style={{ marginBottom: 28 }}>
            <label style={{ marginBottom: 12, display: 'block' }}>
              AI Enhancement Mode
              <span style={{ color: '#888', fontWeight: 400, marginLeft: 8, fontSize: 12 }}>
                — applies to every image in this batch
              </span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
              {MODES.map(m => (
                <div
                  key={m.id}
                  onClick={() => setDefaultMode(m.id)}
                  style={{
                    border: `2px solid ${defaultMode === m.id ? '#d4af37' : '#2a2a2a'}`,
                    borderRadius: 10,
                    padding: '12px 14px',
                    cursor: 'pointer',
                    background: defaultMode === m.id ? 'rgba(212,175,55,0.06)' : '#111',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{m.icon}</div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: defaultMode === m.id ? '#d4af37' : '#eee', marginBottom: 4 }}>
                    {m.label}
                  </div>
                  <div style={{ fontSize: 11, color: '#666', lineHeight: 1.5 }}>{m.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="image-upload"
            style={{
              border: `2px dashed ${dragOver ? '#d4af37' : '#333'}`,
              borderRadius: 12,
              padding: 48,
              textAlign: 'center',
              cursor: 'pointer',
              background: dragOver ? 'rgba(212,175,55,0.05)' : 'transparent',
              transition: 'all 0.2s',
            }}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
          >
            <div style={{ fontSize: 48, marginBottom: 12 }}>📁</div>
            <p style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>
              Drag & drop abaya images here
            </p>
            <p style={{ color: '#888', marginBottom: 16 }}>
              or click to browse — up to 50 images at once (JPG, PNG, WebP)
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </div>

          {selectedFiles.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>{selectedFiles.length} image{selectedFiles.length !== 1 ? 's' : ''} selected</h3>
                <button className="btn btn-secondary btn-small" onClick={() => setSelectedFiles([])}>
                  Clear All
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 12, marginBottom: 20 }}>
                {selectedFiles.map((file, idx) => (
                  <div key={idx} style={{ position: 'relative' }}>
                    <img
                      src={URL.createObjectURL(file)}
                      alt=""
                      style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 8 }}
                    />
                    <button
                      onClick={() => removeFile(idx)}
                      style={{
                        position: 'absolute', top: 4, right: 4,
                        background: 'rgba(0,0,0,0.7)', color: '#fff',
                        border: 'none', borderRadius: '50%',
                        width: 22, height: 22, cursor: 'pointer', fontSize: 12,
                      }}
                    >✕</button>
                    <div style={{ fontSize: 10, color: '#888', marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {file.name}
                    </div>
                  </div>
                ))}
              </div>

              {error && <div style={{ color: '#ef4444', marginBottom: 12 }}>{error}</div>}

              {uploading && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ background: '#222', borderRadius: 8, height: 8, overflow: 'hidden' }}>
                    <div style={{ width: `${uploadProgress}%`, background: '#d4af37', height: '100%', transition: 'width 0.3s' }} />
                  </div>
                  <div style={{ color: '#888', fontSize: 13, marginTop: 6 }}>Uploading... {uploadProgress}%</div>
                </div>
              )}

              <button
                className="btn btn-primary"
                onClick={handleUpload}
                disabled={uploading}
                style={{ width: '100%', padding: '14px' }}
              >
                {uploading ? 'Uploading...' : `Upload ${selectedFiles.length} Images & Create Drafts`}
              </button>
            </div>
          )}
        </div>
      )}

      {batch && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0 }}>Batch Created ✓</h3>
              {batch.label && <div style={{ color: '#888', marginTop: 4 }}>{batch.label}</div>}
              <div style={{ color: '#888', fontSize: 14, marginTop: 4 }}>{drafts.length} drafts created</div>
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                className="btn btn-primary"
                onClick={handleProcessAll}
                disabled={processingAll}
              >
                {processingAll ? `Processing... (${processedCount}/${drafts.length})` : '⚡ Process All with AI'}
              </button>
            </div>
          </div>

          {processingAll && (
            <div style={{ marginBottom: 20 }}>
              <div style={{ background: '#222', borderRadius: 8, height: 10, overflow: 'hidden' }}>
                <div style={{ width: `${drafts.length > 0 ? (processedCount / drafts.length) * 100 : 0}%`, background: '#d4af37', height: '100%', transition: 'width 0.3s' }} />
              </div>
              <div style={{ color: '#888', fontSize: 13, marginTop: 6 }}>
                AI processing: {processedCount} of {drafts.length} done
              </div>
            </div>
          )}

          {error && <div style={{ color: '#ef4444', marginBottom: 12 }}>{error}</div>}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 16 }}>
            {drafts.map(draft => (
              <div
                key={draft.id}
                style={{ cursor: 'pointer', borderRadius: 8, overflow: 'hidden', background: '#111', border: '1px solid #222' }}
                onClick={() => navigate(`/drafts/${draft.id}`)}
              >
                <img
                  src={draft.originalImagePath}
                  alt=""
                  style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover' }}
                  onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                />
                <div style={{ padding: '8px 10px' }}>
                  <span style={{
                    display: 'inline-block',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 600,
                    background: `${statusColor(draft.status)}22`,
                    color: statusColor(draft.status),
                  }}>
                    {draft.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 24, textAlign: 'center' }}>
            <button className="btn btn-primary" onClick={() => navigate('/drafts')}>
              Go to Draft Queue →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
