import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import api from '../api';

export default function AbayaForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEditing = !!id;

  const [form, setForm] = useState({
    name: '',
    brand: 'THE LAMORAH',
    description: '',
    material: '',
    price: '',
    category: 'Everyday',
    availabilityType: 'Both',
    isActive: true,
    colors: '',
    style: '',
    fabric: ''
  });
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<{ id: string; url: string }[]>([]);

  const { data: abaya } = useQuery({
    queryKey: ['abaya', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.get(`/admin/abayas`);
      return response.data.find((a: any) => a.id === id);
    },
    enabled: !!id
  });

  useEffect(() => {
    if (abaya) {
      setForm({
        name: abaya.name,
        brand: abaya.brand,
        description: abaya.description,
        material: abaya.material,
        price: String(abaya.price),
        category: abaya.category,
        availabilityType: abaya.availabilityType,
        isActive: abaya.isActive,
        colors: abaya.colors?.join(', ') || '',
        style: abaya.style || '',
        fabric: abaya.fabric || ''
      });
      setExistingImages(abaya.images || []);
    }
  }, [abaya]);

  const mutation = useMutation({
    mutationFn: async (formData: FormData) => {
      if (isEditing) {
        return api.patch(`/admin/abayas/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }
      return api.post('/admin/abayas', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
    },
    onSuccess: () => navigate('/abayas')
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: string) => api.delete(`/admin/abayas/${id}/images/${imageId}`),
    onSuccess: (_, imageId) => {
      setExistingImages(prev => prev.filter(img => img.id !== imageId));
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      if (key === 'colors' && value) {
        formData.append(key, JSON.stringify(value.split(',').map(c => c.trim())));
      } else if (key === 'isActive') {
        formData.append(key, String(value));
      } else {
        formData.append(key, String(value));
      }
    });

    images.forEach(image => {
      formData.append('images', image);
    });

    mutation.mutate(formData);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setImages(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>{isEditing ? 'Edit Abaya' : 'Add New Abaya'}</h2>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Brand</label>
              <input
                type="text"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Material</label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Fabric</label>
              <input
                type="text"
                value={form.fabric}
                onChange={(e) => setForm({ ...form, fabric: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Price (AED)</label>
              <input
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="Everyday">Everyday</option>
                <option value="Occasion">Occasion</option>
                <option value="Travel">Travel</option>
                <option value="Couture">Couture</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Availability Type</label>
              <select
                value={form.availabilityType}
                onChange={(e) => setForm({ ...form, availabilityType: e.target.value })}
              >
                <option value="Ready-Made">Ready-Made</option>
                <option value="Custom">Custom</option>
                <option value="Both">Both</option>
              </select>
            </div>
            <div className="form-group">
              <label>Colors (comma-separated)</label>
              <input
                type="text"
                value={form.colors}
                onChange={(e) => setForm({ ...form, colors: e.target.value })}
                placeholder="Black, Navy, Burgundy"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Style</label>
            <input
              type="text"
              value={form.style}
              onChange={(e) => setForm({ ...form, style: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label>Images</label>
            <div className="image-upload" onClick={() => fileInputRef.current?.click()}>
              <p>Click to upload images (1080x1600 recommended)</p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageSelect}
                style={{ display: 'none' }}
              />
            </div>
            <div className="image-preview">
              {existingImages.map((img) => (
                <div key={img.id} className="image-preview-item">
                  <img src={img.url} alt="" />
                  <button type="button" onClick={() => deleteImageMutation.mutate(img.id)}>
                    X
                  </button>
                </div>
              ))}
              {images.map((img, idx) => (
                <div key={idx} className="image-preview-item">
                  <img src={URL.createObjectURL(img)} alt="" />
                  <button
                    type="button"
                    onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                  >
                    X
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label>
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              {' '}Active (visible to users)
            </label>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" className="btn btn-primary" disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving...' : (isEditing ? 'Update Abaya' : 'Create Abaya')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/abayas')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
