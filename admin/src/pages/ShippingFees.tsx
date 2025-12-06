import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../api';

interface ShippingFee {
  id: string;
  country: string;
  emirate: string | null;
  fee: number;
  isDefault: boolean;
}

export default function ShippingFees() {
  const [showForm, setShowForm] = useState(false);
  const [country, setCountry] = useState('');
  const [fee, setFee] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const queryClient = useQueryClient();

  const { data: fees, isLoading } = useQuery({
    queryKey: ['shipping-fees'],
    queryFn: async () => {
      const response = await api.get('/admin/shipping-fees');
      return response.data as ShippingFee[];
    }
  });

  const createMutation = useMutation({
    mutationFn: (data: { country: string; fee: number; isDefault: boolean }) =>
      api.post('/admin/shipping-fees', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shipping-fees'] });
      setShowForm(false);
      setCountry('');
      setFee('');
      setIsDefault(false);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      country,
      fee: parseFloat(fee),
      isDefault
    });
  };

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Shipping Fees</h2>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          Add Shipping Fee
        </button>
      </div>

      <div className="card">
        {fees && fees.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Country</th>
                <th>Fee (AED)</th>
                <th>Default</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((item) => (
                <tr key={item.id}>
                  <td>{item.country}</td>
                  <td>AED {item.fee}</td>
                  <td>
                    {item.isDefault && <span className="badge badge-approved">Default</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No shipping fees configured</p>
            <p style={{ marginTop: '10px', fontSize: '14px', color: '#888' }}>
              Add shipping fees for different countries to enable checkout.
            </p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Add Shipping Fee</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Country</label>
                <select value={country} onChange={(e) => setCountry(e.target.value)} required>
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
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  required
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="form-group">
                <label>
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />
                  {' '}Set as default (used when no specific fee is found)
                </label>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Adding...' : 'Add Fee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
