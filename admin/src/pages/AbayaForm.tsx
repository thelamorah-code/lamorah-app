import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';

interface ShippingFee {
  id: string;
  country: string;
  fee: number;
}

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'];
const ALL_SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'];

export default function AbayaForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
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
    fabric: '',
    sizes: DEFAULT_SIZES as string[]
  });
  const [images, setImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<{ id: string; url: string }[]>([]);
  
  const [showShippingForm, setShowShippingForm] = useState(false);
  const [newShippingCountry, setNewShippingCountry] = useState('');
  const [newShippingFee, setNewShippingFee] = useState('');

  const { data: abaya } = useQuery({
    queryKey: ['abaya', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.get(`/admin/abayas`);
      return response.data.find((a: any) => a.id === id);
    },
    enabled: !!id
  });

  const { data: productShippingData, isLoading: shippingLoading, isError: shippingError } = useQuery({
    queryKey: ['abaya-shipping', id],
    queryFn: async () => {
      if (!id) return [];
      const response = await api.get(`/admin/abayas/${id}/shipping`);
      return response.data as ShippingFee[];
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
        fabric: abaya.fabric || '',
        sizes: abaya.sizes || DEFAULT_SIZES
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

  const addShippingMutation = useMutation({
    mutationFn: (data: { country: string; fee: number }) =>
      api.post(`/admin/abayas/${id}/shipping`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['abaya-shipping', id] });
      queryClient.invalidateQueries({ queryKey: ['abaya', id] });
      queryClient.invalidateQueries({ queryKey: ['abayas'] });
      setShowShippingForm(false);
      setNewShippingCountry('');
      setNewShippingFee('');
    }
  });

  const deleteShippingMutation = useMutation({
    mutationFn: (feeId: string) => api.delete(`/admin/abayas/${id}/shipping/${feeId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['abaya-shipping', id] });
      queryClient.invalidateQueries({ queryKey: ['abaya', id] });
      queryClient.invalidateQueries({ queryKey: ['abayas'] });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData();

    Object.entries(form).forEach(([key, value]) => {
      if (key === 'colors' && value) {
        formData.append(key, JSON.stringify((value as string).split(',').map(c => c.trim())));
      } else if (key === 'sizes') {
        formData.append(key, JSON.stringify(value));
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

  const toggleSize = (size: string) => {
    setForm(prev => ({
      ...prev,
      sizes: prev.sizes.includes(size)
        ? prev.sizes.filter(s => s !== size)
        : [...prev.sizes, size]
    }));
  };

  const handleAddShipping = (e: React.FormEvent) => {
    e.preventDefault();
    if (newShippingCountry && newShippingFee) {
      addShippingMutation.mutate({
        country: newShippingCountry,
        fee: parseFloat(newShippingFee)
      });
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
            <label>Available Sizes</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '8px' }}>
              {ALL_SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  style={{
                    padding: '8px 16px',
                    border: form.sizes.includes(size) ? '2px solid #d4af37' : '2px solid #ddd',
                    background: form.sizes.includes(size) ? '#d4af37' : '#fff',
                    color: form.sizes.includes(size) ? '#fff' : '#333',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: form.sizes.includes(size) ? '600' : '400'
                  }}
                >
                  {size}
                </button>
              ))}
            </div>
            <small style={{ color: '#888', marginTop: '4px', display: 'block' }}>
              Click to select/deselect sizes. Selected: {form.sizes.join(', ') || 'None'}
            </small>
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

      {isEditing && (
        <div className="card" style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0 }}>Product-Specific Shipping Fees</h3>
            <button 
              type="button" 
              className="btn btn-primary btn-small"
              onClick={() => setShowShippingForm(true)}
            >
              Add Shipping Fee
            </button>
          </div>
          
          <p style={{ color: '#888', fontSize: '14px', marginBottom: '15px' }}>
            Add custom shipping fees for this product. These will override global shipping fees.
          </p>

          {shippingLoading ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
              Loading shipping fees...
            </div>
          ) : shippingError ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#ff4444' }}>
              Failed to load shipping fees. Please refresh the page.
            </div>
          ) : productShippingData && productShippingData.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Country</th>
                  <th>Fee (AED)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {productShippingData.map((fee) => (
                  <tr key={fee.id}>
                    <td>{fee.country}</td>
                    <td>AED {fee.fee}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger btn-small"
                        onClick={() => deleteShippingMutation.mutate(fee.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
              No product-specific shipping fees. Global rates will apply.
            </div>
          )}

          {showShippingForm && (
            <div className="modal-overlay" onClick={() => setShowShippingForm(false)}>
              <div className="modal" onClick={(e) => e.stopPropagation()}>
                <h3>Add Shipping Fee for this Product</h3>
                <form onSubmit={handleAddShipping}>
                  <div className="form-group">
                    <label>Country</label>
                    <select 
                      value={newShippingCountry} 
                      onChange={(e) => setNewShippingCountry(e.target.value)} 
                      required
                    >
                      <option value="">Select country</option>
                      <option value="UAE">UAE</option>
                      <option value="Saudi Arabia">Saudi Arabia</option>
                      <option value="Kuwait">Kuwait</option>
                      <option value="Qatar">Qatar</option>
                      <option value="Bahrain">Bahrain</option>
                      <option value="Oman">Oman</option>
                      <option value="Jordan">Jordan</option>
                      <option value="Egypt">Egypt</option>
                      <option value="International">International</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Fee (AED)</label>
                    <input
                      type="number"
                      value={newShippingFee}
                      onChange={(e) => setNewShippingFee(e.target.value)}
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <div className="modal-actions">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowShippingForm(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={addShippingMutation.isPending}>
                      {addShippingMutation.isPending ? 'Adding...' : 'Add Fee'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
