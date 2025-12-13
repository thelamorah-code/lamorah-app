import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  heroImage: string | null;
  order: number;
  isActive: boolean;
}

export default function Categories() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await api.get('/admin/categories');
      return response.data as Category[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: FormData }) => {
      return api.patch(`/admin/categories/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingId(null);
      setUploadingId(null);
    }
  });

  const deleteImageMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/categories/${id}/image`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] })
  });

  const handleEdit = (category: Category) => {
    setEditingId(category.id);
    setEditForm({ name: category.name, description: category.description || '' });
  };

  const handleSave = (id: string) => {
    const formData = new FormData();
    formData.append('name', editForm.name);
    formData.append('description', editForm.description);
    updateMutation.mutate({ id, formData });
  };

  const handleImageUpload = (id: string, file: File) => {
    setUploadingId(id);
    const formData = new FormData();
    formData.append('heroImage', file);
    updateMutation.mutate({ id, formData });
  };

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Categories</h2>
      </div>

      <div className="card">
        <p style={{ color: '#888', marginBottom: '20px' }}>
          Manage your abaya categories. You can change names, add descriptions, and upload hero images that appear on the Explore Collections screen.
        </p>

        <div style={{ display: 'grid', gap: '20px' }}>
          {categories?.map((category) => (
            <div 
              key={category.id} 
              style={{ 
                border: '1px solid #333', 
                borderRadius: '8px', 
                padding: '20px',
                background: '#1a1a1a'
              }}
            >
              <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                {/* Hero Image */}
                <div style={{ flexShrink: 0 }}>
                  <div 
                    style={{ 
                      width: '160px', 
                      height: '100px', 
                      borderRadius: '8px',
                      overflow: 'hidden',
                      background: '#333',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                    onClick={() => {
                      setUploadingId(category.id);
                      fileInputRef.current?.click();
                    }}
                  >
                    {category.heroImage ? (
                      <>
                        <img 
                          src={category.heroImage} 
                          alt={category.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteImageMutation.mutate(category.id);
                          }}
                          style={{
                            position: 'absolute',
                            top: '5px',
                            right: '5px',
                            background: 'rgba(0,0,0,0.7)',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '50%',
                            width: '24px',
                            height: '24px',
                            cursor: 'pointer',
                            fontSize: '12px'
                          }}
                        >
                          ✕
                        </button>
                      </>
                    ) : (
                      <span style={{ color: '#666', fontSize: '12px', textAlign: 'center' }}>
                        Click to upload<br/>hero image
                      </span>
                    )}
                  </div>
                </div>

                {/* Category Info */}
                <div style={{ flex: 1 }}>
                  {editingId === category.id ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Category Name"
                        style={{ 
                          padding: '8px 12px',
                          borderRadius: '4px',
                          border: '1px solid #444',
                          background: '#222',
                          color: '#fff',
                          fontSize: '16px'
                        }}
                      />
                      <textarea
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        placeholder="Description (optional)"
                        rows={2}
                        style={{ 
                          padding: '8px 12px',
                          borderRadius: '4px',
                          border: '1px solid #444',
                          background: '#222',
                          color: '#fff',
                          fontSize: '14px',
                          resize: 'vertical'
                        }}
                      />
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button 
                          className="btn btn-primary btn-small"
                          onClick={() => handleSave(category.id)}
                          disabled={updateMutation.isPending}
                        >
                          {updateMutation.isPending ? 'Saving...' : 'Save'}
                        </button>
                        <button 
                          className="btn btn-secondary btn-small"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                        <h3 style={{ margin: 0, color: '#d4af37' }}>{category.name}</h3>
                        <span style={{ color: '#666', fontSize: '12px' }}>({category.slug})</span>
                      </div>
                      <p style={{ color: '#888', margin: '5px 0', fontSize: '14px' }}>
                        {category.description || 'No description'}
                      </p>
                      <button 
                        className="btn btn-secondary btn-small"
                        onClick={() => handleEdit(category)}
                        style={{ marginTop: '10px' }}
                      >
                        Edit
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files?.[0] && uploadingId) {
              handleImageUpload(uploadingId, e.target.files[0]);
            }
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
