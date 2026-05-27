import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

const CATEGORIES = ['Everyday', 'Occasion', 'Travel', 'Couture'];

const MODES = [
  { id: 'clean_product_image',      icon: '✨', label: 'Clean Product Image',        desc: 'Remove overlays & text. Clean or white background. Keep abaya as-is.' },
  { id: 'faceless_model_lifestyle', icon: '🌿', label: 'Faceless Model – Lifestyle', desc: 'Modest faceless model in a Gulf/UAE lifestyle setting. No face shown.' },
  { id: 'luxury_flatlay',           icon: '🖼️', label: 'Luxury Flat Lay',            desc: 'Top-down flat lay on marble or gold surface with UAE lifestyle props.' },
  { id: 'mannequin_ecommerce',      icon: '🪆', label: 'Mannequin – Ecommerce',      desc: 'White mannequin on pure white background. Full garment clearly visible.' },
  { id: 'original_only',            icon: '🔒', label: 'Original Only – No AI',      desc: 'Skip AI enhancement entirely. Publish original image after review.' },
];

const PROCESSING_STATUSES = ['cleaning', 'background_removal', 'embedding', 'duplicate_check', 'processing'];

const STATUS_STEPS = [
  { key: 'cleaning',          label: 'Removing text overlays',     icon: '🧹' },
  { key: 'background_removal',label: 'Removing background',        icon: '✂️' },
  { key: 'embedding',         label: 'Generating CLIP embedding',  icon: '🔬' },
  { key: 'duplicate_check',   label: 'Checking for duplicates',    icon: '🔍' },
];

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    uploaded: '#888',
    cleaning: '#f59e0b', background_removal: '#f59e0b',
    embedding: '#3b82f6', duplicate_check: '#3b82f6',
    processing: '#f59e0b', ai_ready: '#3b82f6',
    needs_review: '#8b5cf6', approved: '#10b981',
    published: '#059669', failed: '#ef4444',
  };
  return map[s] || '#888';
};

const statusLabel = (s: string) => {
  const map: Record<string, string> = {
    uploaded: 'Uploaded', cleaning: 'Removing Text', background_removal: 'Removing BG',
    embedding: 'Embedding', duplicate_check: 'Dup. Check', processing: 'Processing',
    ai_ready: 'AI Ready', needs_review: 'Needs Review',
    approved: 'Approved', published: 'Published', failed: 'Failed',
  };
  return map[s] || s.replace(/_/g, ' ');
};

interface Flag { key: string; label: string; severity: 'error' | 'warn' }

const FLAGS: Flag[] = [
  { key: 'flagPhoneOverlay',       label: 'Phone number / text overlay present',  severity: 'error' },
  { key: 'flagPriceOverlay',       label: 'Price overlay present',                severity: 'error' },
  { key: 'flagLowQuality',         label: 'Low image quality detected',            severity: 'warn'  },
  { key: 'flagClutteredBackground',label: 'Background clutter detected',           severity: 'warn'  },
  { key: 'flagFaceVisible',        label: 'Face visible in image',                 severity: 'warn'  },
  { key: 'flagColorLowConfidence', label: 'Color confidence low — please verify',  severity: 'warn'  },
  { key: 'flagMissingPrice',       label: 'Price not set',                         severity: 'error' },
  { key: 'flagMissingSeller',      label: 'Seller / brand not set',                severity: 'warn'  },
];

interface ChecklistItem {
  key: string;
  label: string;
  required: boolean;
}

const CHECKLIST: ChecklistItem[] = [
  { key: 'originalReviewed',    label: 'Original image reviewed',                        required: true  },
  { key: 'imageApproved',       label: 'Approved image selected (original or AI)',        required: true  },
  { key: 'titleChecked',        label: 'Title verified and looks good',                   required: true  },
  { key: 'colorChecked',        label: 'Color confirmed (not Unknown)',                   required: true  },
  { key: 'priceAdded',          label: 'Price added (AED)',                               required: true  },
  { key: 'sellerChecked',       label: 'Seller / brand verified',                        required: false },
  { key: 'categoryChecked',     label: 'Category confirmed',                             required: true  },
  { key: 'overlayAccepted',     label: 'Phone/text overlay removed or accepted as-is',   required: true  },
];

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
    // Auto-poll every 2s while AI pipeline is running so admin sees live step updates
    refetchInterval: (query) => {
      const status = (query.state.data as any)?.status;
      return status && PROCESSING_STATUSES.includes(status) ? 2000 : false;
    },
  });

  const [form, setForm] = useState({
    name: '', price: '', category: 'Everyday', brand: 'THE LAMORAH',
    material: '', fabric: '', style: '', colors: '', adminNotes: '',
    aiSuggestedName: '', aiColor: '', aiFabric: '', aiStyle: '', aiCut: '',
    aiSleeveType: '', aiOccasion: '', aiEmbroideryLevel: '', aiOpenClosed: '',
    aiLuxuryLevel: '', aiDescription: '', aiCategory: '',
  });
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [chosenImage, setChosenImage] = useState<'original' | 'ai'>('original');
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [saveMsg, setSaveMsg] = useState('');
  const [publishError, setPublishError] = useState('');
  const [enhancementMode, setEnhancementMode] = useState('clean_product_image');

  useEffect(() => {
    if (draft) {
      setForm({
        name:             draft.name || '',
        price:            draft.price ? String(draft.price) : '',
        category:         draft.category || draft.aiCategory || 'Everyday',
        brand:            draft.brand || 'THE LAMORAH',
        material:         draft.material || draft.aiFabric || '',
        fabric:           draft.fabric || draft.aiFabric || '',
        style:            draft.style || draft.aiStyle || '',
        colors:           draft.colors?.join(', ') || (draft.aiColor && draft.aiColor !== 'Unknown' ? draft.aiColor : ''),
        adminNotes:       draft.adminNotes || '',
        aiSuggestedName:  draft.aiSuggestedName || '',
        aiColor:          draft.aiColor || '',
        aiFabric:         draft.aiFabric || '',
        aiStyle:          draft.aiStyle || '',
        aiCut:            draft.aiCut || '',
        aiSleeveType:     draft.aiSleeveType || '',
        aiOccasion:       draft.aiOccasion || '',
        aiEmbroideryLevel:draft.aiEmbroideryLevel || '',
        aiOpenClosed:     draft.aiOpenClosed || '',
        aiLuxuryLevel:    draft.aiLuxuryLevel || '',
        aiDescription:    draft.aiDescription || '',
        aiCategory:       draft.aiCategory || '',
      });
      const f: Record<string, boolean> = {};
      FLAGS.forEach(fl => { f[fl.key] = draft[fl.key] || false; });
      setFlags(f);
      if (draft.approvedImagePath === draft.aiImagePath && draft.aiImagePath) {
        setChosenImage('ai');
      }
      if (draft.enhancementMode) setEnhancementMode(draft.enhancementMode);
    }
  }, [draft]);

  const saveMutation = useMutation({
    mutationFn: (data: any) => api.patch(`/admin/bulk-upload/drafts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['draft', id] });
      setSaveMsg('Saved ✓');
      setTimeout(() => setSaveMsg(''), 2500);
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
    onSuccess: () => {
      setPublishError('');
      queryClient.invalidateQueries({ queryKey: ['draft', id] });
    },
    onError: (err: any) => {
      setPublishError(err.response?.data?.error || 'Publish failed');
    },
  });

  const handleSave = () => {
    const flagData: Record<string, boolean> = {};
    FLAGS.forEach(fl => { flagData[fl.key] = flags[fl.key] || false; });
    saveMutation.mutate({
      name:             form.name || undefined,
      price:            form.price ? parseFloat(form.price) : undefined,
      category:         form.category,
      brand:            form.brand,
      material:         form.material,
      fabric:           form.fabric,
      style:            form.style,
      colors:           form.colors ? form.colors.split(',').map(c => c.trim()).filter(Boolean) : [],
      adminNotes:       form.adminNotes,
      aiDescription:    form.aiDescription,
      aiSuggestedName:  form.aiSuggestedName,
      aiColor:          form.aiColor,
      aiFabric:         form.aiFabric,
      aiStyle:          form.aiStyle,
      aiCut:            form.aiCut,
      aiSleeveType:     form.aiSleeveType,
      aiOccasion:       form.aiOccasion,
      aiEmbroideryLevel:form.aiEmbroideryLevel,
      aiOpenClosed:     form.aiOpenClosed,
      aiLuxuryLevel:    form.aiLuxuryLevel,
      aiCategory:       form.aiCategory,
      ...flagData,
    });
  };

  const handleChooseImage = (choice: 'original' | 'ai') => {
    setChosenImage(choice);
    approveImageMutation.mutate(choice);
  };

  const toggleFlag = (key: string) => {
    setFlags(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCheck = (key: string) => {
    setChecklist(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const requiredChecksComplete = CHECKLIST.filter(c => c.required).every(c => checklist[c.key]);
  const activeFlags = FLAGS.filter(f => flags[f.key]);

  if (isLoading) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading...</div>;
  if (!draft) return <div style={{ padding: 40, textAlign: 'center', color: '#ef4444' }}>Draft not found</div>;

  const isActivelyProcessing = PROCESSING_STATUSES.includes(draft.status);
  const isProcessed = !['uploaded', ...PROCESSING_STATUSES, 'failed'].includes(draft.status);
  const canApprove = ['needs_review', 'ai_ready'].includes(draft.status);
  const canPublish = draft.status === 'approved';

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-secondary btn-small" onClick={() => navigate('/drafts')}>← Back</button>
          <h2 style={{ margin: 0 }}>Review Draft</h2>
          <span style={{
            padding: '4px 12px', borderRadius: 12, fontSize: 13, fontWeight: 600,
            background: `${statusColor(draft.status)}22`, color: statusColor(draft.status),
            display: 'flex', alignItems: 'center', gap: 6,
          }}>
            {isActivelyProcessing && (
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', fontSize: 12 }}>⟳</span>
            )}
            {statusLabel(draft.status)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {(draft.status === 'uploaded' || draft.status === 'failed') && !isActivelyProcessing && (
            <button className="btn btn-secondary" onClick={() => processMutation.mutate()} disabled={processMutation.isPending}>
              {processMutation.isPending ? 'Starting...' : '⚡ Run AI Pipeline'}
            </button>
          )}
          {isActivelyProcessing && (
            <span style={{ color: '#f59e0b', fontSize: 13, alignSelf: 'center' }}>AI processing — auto-refreshing…</span>
          )}
          {canApprove && (
            <button className="btn btn-secondary" onClick={() => approveMutation.mutate()} disabled={approveMutation.isPending}>
              ✓ Mark Approved
            </button>
          )}
          {canPublish && (
            <button
              className="btn btn-primary"
              disabled={!requiredChecksComplete || publishMutation.isPending}
              title={!requiredChecksComplete ? 'Complete the review checklist first' : ''}
              onClick={() => {
                setPublishError('');
                if (confirm('Publish this as a live listing on the app?')) publishMutation.mutate();
              }}
            >
              {publishMutation.isPending ? 'Publishing...' : '🚀 Publish Live'}
            </button>
          )}
          {draft.status === 'published' && (
            <span style={{ color: '#10b981', fontWeight: 600, alignSelf: 'center' }}>✓ Live on feed</span>
          )}
        </div>
      </div>

      {publishError && (
        <div style={{ background: '#ef444422', border: '1px solid #ef4444', borderRadius: 8, padding: 14, marginBottom: 16, color: '#ef4444', fontSize: 14 }}>
          <strong>Cannot publish:</strong> {publishError}
        </div>
      )}

      {/* Storage info strip */}
      {draft.originalImagePath && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', background: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: 8, marginBottom: 16, fontSize: 12 }}>
          {draft.originalImagePath.startsWith('https://res.cloudinary.com') ? (
            <><span style={{ color: '#10b981' }}>☁ Cloudinary</span><span style={{ color: '#444' }}>|</span><span style={{ color: '#666' }}>Original stored permanently in cloud</span></>
          ) : (
            <><span style={{ color: '#f59e0b' }}>💾 Local storage</span><span style={{ color: '#444' }}>|</span><span style={{ color: '#666' }}>Image stored on server — configure Cloudinary for persistent cloud storage</span></>
          )}
          {draft.aiImagePath && (
            <><span style={{ color: '#444' }}>|</span>
            {draft.aiImagePath.startsWith('https://res.cloudinary.com')
              ? <span style={{ color: '#10b981' }}>AI image ☁ cloud</span>
              : <span style={{ color: '#888' }}>AI image 💾 local</span>
            }</>
          )}
          <span style={{ color: '#444', marginLeft: 'auto' }}>Mode: <span style={{ color: '#d4af37' }}>{MODES.find(m => m.id === enhancementMode)?.icon} {MODES.find(m => m.id === enhancementMode)?.label}</span></span>
        </div>
      )}

      {/* Processing Progress Steps */}
      {isActivelyProcessing && (
        <div style={{ background: '#0a0800', border: '1px solid #f59e0b33', borderRadius: 8, padding: 16, marginBottom: 16 }}>
          <div style={{ fontWeight: 600, color: '#f59e0b', fontSize: 13, marginBottom: 12 }}>
            ⟳ AI Pipeline Running — please wait
          </div>
          <div style={{ display: 'flex', gap: 0 }}>
            {STATUS_STEPS.map((step, i) => {
              const stepIndex = STATUS_STEPS.findIndex(s => s.key === draft.status);
              const currentIndex = stepIndex === -1 ? -1 : stepIndex;
              const done = i < currentIndex;
              const active = i === currentIndex;
              return (
                <div key={step.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, position: 'relative' }}>
                  {i > 0 && (
                    <div style={{ position: 'absolute', left: 0, top: 12, width: '50%', height: 2, background: done || active ? '#f59e0b' : '#222' }} />
                  )}
                  {i < STATUS_STEPS.length - 1 && (
                    <div style={{ position: 'absolute', right: 0, top: 12, width: '50%', height: 2, background: done ? '#f59e0b' : '#222' }} />
                  )}
                  <div style={{
                    width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, zIndex: 1,
                    background: done ? '#f59e0b' : active ? '#f59e0b22' : '#111',
                    border: `2px solid ${done || active ? '#f59e0b' : '#333'}`,
                    color: done ? '#000' : active ? '#f59e0b' : '#444',
                  }}>
                    {done ? '✓' : step.icon}
                  </div>
                  <div style={{ fontSize: 10, color: done ? '#f59e0b' : active ? '#fff' : '#444', textAlign: 'center', lineHeight: 1.3 }}>
                    {step.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Duplicate / Similarity Warning Banner */}
      {isProcessed && draft.duplicateType && draft.duplicateType !== 'none' && (
        <div style={{
          background: draft.duplicateType === 'exact' ? '#1a0000' : '#0f0a00',
          border: `1px solid ${draft.duplicateType === 'exact' ? '#ef444466' : '#f59e0b66'}`,
          borderRadius: 8, padding: '14px 16px', marginBottom: 16,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <span style={{ fontWeight: 700, fontSize: 14, color: draft.duplicateType === 'exact' ? '#ef4444' : '#f59e0b' }}>
                {draft.duplicateType === 'exact' ? '✕ Exact Duplicate Detected' : '⚠ Similar Design Found'}
              </span>
              <span style={{ marginLeft: 10, fontSize: 12, color: '#666' }}>
                Similarity: <strong style={{ color: '#ccc' }}>{draft.duplicateScore ? `${(draft.duplicateScore * 100).toFixed(1)}%` : '—'}</strong>
              </span>
            </div>
            <span style={{ fontSize: 11, color: '#555', background: '#1a1a1a', padding: '3px 8px', borderRadius: 10 }}>
              CLIP cosine similarity
            </span>
          </div>
          {draft.duplicateMatchName && (
            <div style={{ marginTop: 8, fontSize: 13, color: '#888' }}>
              Closest match:{' '}
              <strong style={{ color: '#ccc' }}>{draft.duplicateMatchName}</strong>
              {draft.duplicateMatchSource === 'abaya' && (
                <span style={{ color: '#555', marginLeft: 6 }}>(published abaya)</span>
              )}
              {draft.duplicateMatchSource === 'draft' && (
                <span style={{ color: '#555', marginLeft: 6 }}>(existing draft)</span>
              )}
            </div>
          )}
          {draft.duplicateType === 'exact' && (
            <div style={{ marginTop: 10, fontSize: 12, color: '#ef444499', borderTop: '1px solid #ef444422', paddingTop: 8 }}>
              Publishing is blocked for exact duplicates. If this is intentional (e.g. different colorway), dismiss by clearing the duplicate flag below.
            </div>
          )}
        </div>
      )}

      {/* Embedding / Duplicate Check Skipped Note */}
      {isProcessed && !draft.duplicateType && draft.aiError?.includes('REPLICATE_API_TOKEN') && (
        <div style={{ background: '#0a0a0a', border: '1px solid #333', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: '#666' }}>
          🔬 Duplicate check skipped — add <code style={{ color: '#d4af37' }}>REPLICATE_API_TOKEN</code> as a Replit secret to enable CLIP embeddings and similarity detection.
          <a href="https://replicate.com/account/api-tokens" target="_blank" rel="noreferrer" style={{ color: '#3b82f6', marginLeft: 8 }}>Get a free token →</a>
        </div>
      )}

      {/* Quality Flags Banner */}
      {isProcessed && activeFlags.length > 0 && (
        <div style={{ background: '#1a1200', border: '1px solid #f59e0b44', borderRadius: 8, padding: 16, marginBottom: 20 }}>
          <div style={{ fontWeight: 600, color: '#f59e0b', marginBottom: 10, fontSize: 14 }}>
            ⚠ Image Quality Flags Detected
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {activeFlags.map(f => (
              <div key={f.key} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: f.severity === 'error' ? '#ef444422' : '#f59e0b22',
                border: `1px solid ${f.severity === 'error' ? '#ef4444' : '#f59e0b'}44`,
                borderRadius: 6, padding: '5px 10px', fontSize: 13,
                color: f.severity === 'error' ? '#ef4444' : '#f59e0b',
              }}>
                {f.severity === 'error' ? '✕' : '!'} {f.label}
                <button
                  onClick={() => toggleFlag(f.key)}
                  style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 12, padding: 0 }}
                  title="Dismiss flag"
                >
                  dismiss
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 24 }}>
        {/* Left column: Mode + Images + Flags + Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Enhancement Mode Selector */}
          <div className="card">
            <h3 style={{ marginTop: 0, marginBottom: 4, fontSize: 15 }}>AI Enhancement Mode</h3>
            <div style={{ fontSize: 12, color: '#888', marginBottom: 14 }}>
              {draft.status === 'uploaded' || draft.status === 'failed'
                ? 'Choose how the AI should present this abaya before running AI'
                : 'Mode used for AI enhancement — change and re-run AI to switch'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {MODES.map(m => (
                <div
                  key={m.id}
                  onClick={() => {
                    setEnhancementMode(m.id);
                    api.patch(`/admin/bulk-upload/drafts/${id}`, { enhancementMode: m.id });
                  }}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10,
                    border: `2px solid ${enhancementMode === m.id ? '#d4af37' : '#222'}`,
                    borderRadius: 8, padding: '10px 12px', cursor: 'pointer',
                    background: enhancementMode === m.id ? 'rgba(212,175,55,0.06)' : 'transparent',
                    transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: 18, lineHeight: 1.3 }}>{m.icon}</span>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 12, color: enhancementMode === m.id ? '#d4af37' : '#ccc', marginBottom: 2 }}>
                      {m.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#555', lineHeight: 1.5 }}>{m.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Images — side-by-side comparison */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid #1a1a1a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>Image Comparison</h3>
              {isProcessed && (
                <button
                  className="btn btn-secondary btn-small"
                  onClick={() => {
                    if (confirm('Re-run AI enhancement on this draft? The current AI image will be replaced.')) {
                      processMutation.mutate();
                    }
                  }}
                  disabled={processMutation.isPending}
                  style={{ fontSize: 12 }}
                >
                  {processMutation.isPending ? 'Processing…' : '↻ Regenerate AI'}
                </button>
              )}
            </div>

            {/* Side-by-side grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0 }}>

              {/* Original */}
              <div
                style={{
                  cursor: 'pointer', position: 'relative',
                  borderRight: '1px solid #1a1a1a',
                  outline: chosenImage === 'original' ? '3px solid #d4af37' : 'none',
                  outlineOffset: -3,
                }}
                onClick={() => handleChooseImage('original')}
                title="Click to select original as approved image"
              >
                <div style={{
                  position: 'absolute', top: 6, left: 6, zIndex: 2,
                  background: chosenImage === 'original' ? '#d4af37' : 'rgba(0,0,0,0.65)',
                  color: chosenImage === 'original' ? '#000' : '#888',
                  fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 10,
                  textTransform: 'uppercase', letterSpacing: 0.8,
                }}>
                  {chosenImage === 'original' ? '✓ Selected' : 'Original'}
                </div>
                <img
                  src={draft.originalImagePath}
                  alt="Original"
                  style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }}
                  onError={e => { (e.target as HTMLImageElement).style.opacity = '0.15'; }}
                />
              </div>

              {/* AI Enhanced */}
              <div style={{ position: 'relative' }}>
                {draft.aiImagePath ? (
                  <div
                    style={{
                      cursor: 'pointer', height: '100%',
                      outline: chosenImage === 'ai' ? '3px solid #d4af37' : 'none',
                      outlineOffset: -3,
                    }}
                    onClick={() => handleChooseImage('ai')}
                    title="Click to select AI image as approved image"
                  >
                    <div style={{
                      position: 'absolute', top: 6, left: 6, zIndex: 2,
                      background: chosenImage === 'ai' ? '#d4af37' : 'rgba(0,0,0,0.65)',
                      color: chosenImage === 'ai' ? '#000' : '#d4af37',
                      fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 10,
                      textTransform: 'uppercase', letterSpacing: 0.8,
                    }}>
                      {chosenImage === 'ai' ? '✓ Selected' : '✨ AI Enhanced'}
                    </div>
                    <img
                      src={draft.aiImagePath}
                      alt="AI Enhanced"
                      style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', display: 'block' }}
                    />
                  </div>
                ) : processMutation.isPending ? (
                  <div style={{ aspectRatio: '3/4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', color: '#d4af37', gap: 10 }}>
                    <div style={{ fontSize: 28 }}>⚡</div>
                    <div style={{ fontSize: 12, color: '#888', textAlign: 'center', padding: '0 12px' }}>
                      AI processing…<br />this takes ~15s
                    </div>
                  </div>
                ) : (
                  <div style={{ aspectRatio: '3/4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#0a0a0a', color: '#555', gap: 8 }}>
                    <div style={{ fontSize: 24 }}>✨</div>
                    <div style={{ fontSize: 11, textAlign: 'center', padding: '0 12px', lineHeight: 1.6 }}>
                      No AI image yet.<br />Run AI to enhance.
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Select buttons below */}
            {draft.aiImagePath && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderTop: '1px solid #1a1a1a' }}>
                <button
                  onClick={() => handleChooseImage('original')}
                  style={{
                    padding: '10px 0', border: 'none', borderRight: '1px solid #1a1a1a',
                    background: chosenImage === 'original' ? '#d4af3722' : 'transparent',
                    color: chosenImage === 'original' ? '#d4af37' : '#666',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  {chosenImage === 'original' ? '✓ Using Original' : 'Use Original'}
                </button>
                <button
                  onClick={() => handleChooseImage('ai')}
                  style={{
                    padding: '10px 0', border: 'none',
                    background: chosenImage === 'ai' ? '#d4af3722' : 'transparent',
                    color: chosenImage === 'ai' ? '#d4af37' : '#666',
                    fontSize: 12, fontWeight: 600, cursor: 'pointer',
                  }}
                >
                  {chosenImage === 'ai' ? '✓ Using AI Image' : 'Use AI Image'}
                </button>
              </div>
            )}
          </div>

          {/* Quality Flags Control (toggle individually) */}
          {isProcessed && (
            <div className="card">
              <h3 style={{ marginTop: 0, marginBottom: 14, fontSize: 15 }}>Quality Flags</h3>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 12 }}>Toggle to mark or dismiss each flag</div>
              {FLAGS.map(f => (
                <label
                  key={f.key}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0',
                    borderBottom: '1px solid #1a1a1a', cursor: 'pointer',
                    color: flags[f.key] ? (f.severity === 'error' ? '#ef4444' : '#f59e0b') : '#555',
                    fontSize: 13,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={flags[f.key] || false}
                    onChange={() => toggleFlag(f.key)}
                    style={{ width: 14, height: 14 }}
                  />
                  {f.label}
                </label>
              ))}
            </div>
          )}

          {/* Review Checklist */}
          {isProcessed && (
            <div className="card" style={{ border: `1px solid ${requiredChecksComplete ? '#10b98133' : '#f59e0b33'}` }}>
              <h3 style={{ marginTop: 0, marginBottom: 4, fontSize: 15 }}>
                Review Checklist
              </h3>
              <div style={{ fontSize: 12, color: '#888', marginBottom: 14 }}>
                Required items must be checked before publishing
              </div>
              {CHECKLIST.map(item => (
                <label
                  key={item.key}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0',
                    borderBottom: '1px solid #1a1a1a', cursor: 'pointer', fontSize: 13,
                    color: checklist[item.key] ? '#10b981' : (item.required ? '#fff' : '#888'),
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checklist[item.key] || false}
                    onChange={() => toggleCheck(item.key)}
                    style={{ width: 15, height: 15, marginTop: 1, flexShrink: 0 }}
                  />
                  <span>
                    {item.label}
                    {item.required && (
                      <span style={{ color: '#ef4444', marginLeft: 4, fontSize: 11 }}>*</span>
                    )}
                  </span>
                </label>
              ))}
              {canPublish && !requiredChecksComplete && (
                <div style={{ marginTop: 12, color: '#f59e0b', fontSize: 12 }}>
                  ⚠ Complete all required items (*) to enable publish
                </div>
              )}
              {canPublish && requiredChecksComplete && (
                <div style={{ marginTop: 12, color: '#10b981', fontSize: 12 }}>
                  ✓ Ready to publish
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right column: Forms */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Listing Details */}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Listing Details</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Title <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder={form.aiSuggestedName || 'Enter listing title...'}
                  style={{ borderColor: !form.name && !form.aiSuggestedName ? '#ef444466' : undefined }}
                />
                {!form.name && form.aiSuggestedName && (
                  <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
                    AI suggestion: <button
                      style={{ background: 'none', border: 'none', color: '#d4af37', cursor: 'pointer', fontSize: 12, padding: 0 }}
                      onClick={() => setForm(f => ({ ...f, name: f.aiSuggestedName }))}
                    >Use "{form.aiSuggestedName}"</button>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Brand / Seller <span style={{ color: '#888', fontSize: 11 }}>(optional)</span></label>
                <input type="text" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Price (AED) <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="number"
                  value={form.price}
                  onChange={e => setForm({ ...form, price: e.target.value })}
                  placeholder="0"
                  style={{ borderColor: !form.price ? '#ef444466' : undefined }}
                />
              </div>
              <div className="form-group">
                <label>Category <span style={{ color: '#ef4444' }}>*</span></label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Colors <span style={{ color: '#ef4444' }}>*</span></label>
                <input
                  type="text"
                  value={form.colors}
                  onChange={e => setForm({ ...form, colors: e.target.value })}
                  placeholder="Black, Navy…"
                  style={{ borderColor: !form.colors ? '#ef444466' : undefined }}
                />
                {form.aiColor && form.aiColor !== 'Unknown' && !form.colors && (
                  <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
                    AI suggestion: <button
                      style={{ background: 'none', border: 'none', color: '#d4af37', cursor: 'pointer', fontSize: 12, padding: 0 }}
                      onClick={() => setForm(f => ({ ...f, colors: f.aiColor }))}
                    >Use "{form.aiColor}"</button>
                  </div>
                )}
                {(!form.aiColor || form.aiColor === 'Unknown') && (
                  <div style={{ fontSize: 12, color: '#f59e0b', marginTop: 4 }}>⚠ Color could not be detected — please enter manually</div>
                )}
              </div>
              <div className="form-group">
                <label>Style</label>
                <input type="text" value={form.style} onChange={e => setForm({ ...form, style: e.target.value })} />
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

            <div className="form-group">
              <label>Admin Notes</label>
              <textarea value={form.adminNotes} onChange={e => setForm({ ...form, adminNotes: e.target.value })} rows={2} />
            </div>
          </div>

          {/* AI Suggested Tags */}
          {isProcessed && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>AI Suggested Tags <span style={{ fontSize: 13, color: '#888', fontWeight: 400 }}>(all editable)</span></h3>
              <div className="form-row">
                <div className="form-group">
                  <label>AI Suggested Title</label>
                  <input type="text" value={form.aiSuggestedName} onChange={e => setForm({ ...form, aiSuggestedName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Detected Color {flags.flagColorLowConfidence && <span style={{ color: '#f59e0b', fontSize: 11 }}>⚠ low confidence</span>}</label>
                  <input type="text" value={form.aiColor} onChange={e => setForm({ ...form, aiColor: e.target.value })}
                    style={{ borderColor: flags.flagColorLowConfidence ? '#f59e0b66' : undefined }} />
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

          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
            {saveMsg && <span style={{ color: '#10b981' }}>{saveMsg}</span>}
            {canPublish && (
              <button
                className="btn btn-primary"
                disabled={!requiredChecksComplete || publishMutation.isPending}
                title={!requiredChecksComplete ? 'Complete the review checklist first' : ''}
                onClick={() => {
                  setPublishError('');
                  if (confirm('Publish this as a live listing on the app?')) publishMutation.mutate();
                }}
                style={{ marginLeft: 'auto', background: requiredChecksComplete ? undefined : '#333', color: requiredChecksComplete ? undefined : '#666' }}
              >
                {publishMutation.isPending ? 'Publishing...' : '🚀 Publish Live'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
