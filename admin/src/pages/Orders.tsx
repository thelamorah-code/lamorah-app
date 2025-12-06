import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../api';

interface Order {
  id: string;
  userId: string;
  total: number;
  subtotal: number;
  shippingFee: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
  user: { name: string; email: string; phone: string };
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    emirate: string;
    country: string;
  };
  items: {
    id: string;
    quantity: number;
    price: number;
    isCustom: boolean;
    customSize: string;
    abaya: { name: string; images: { url: string }[] };
  }[];
}

export default function Orders() {
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const response = await api.get(`/admin/orders?${params}`);
      return response.data as Order[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.patch(`/admin/orders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      setSelectedOrder(null);
    }
  });

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header">
        <h2>Orders</h2>
      </div>

      <div className="filters">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="card">
        {orders && orders.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.id.slice(0, 8)}...</td>
                  <td>
                    {order.user?.name || 'N/A'}<br />
                    <small>{order.user?.email || order.user?.phone}</small>
                  </td>
                  <td>{order.items.length} items</td>
                  <td>AED {order.total}</td>
                  <td>
                    <span className={`badge badge-${order.paymentStatus === 'paid' ? 'paid' : 'pending'}`}>
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${order.orderStatus}`}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="btn btn-secondary btn-small"
                      onClick={() => setSelectedOrder(order)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty-state">
            <p>No orders found</p>
          </div>
        )}
      </div>

      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Order Details</h3>
            
            <div style={{ marginBottom: '20px' }}>
              <strong>Customer:</strong> {selectedOrder.user?.name}<br />
              <strong>Contact:</strong> {selectedOrder.user?.email || selectedOrder.user?.phone}
            </div>

            <div style={{ marginBottom: '20px' }}>
              <strong>Shipping Address:</strong><br />
              {selectedOrder.shippingAddress.name}<br />
              {selectedOrder.shippingAddress.address}<br />
              {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.emirate}<br />
              {selectedOrder.shippingAddress.country}<br />
              Phone: {selectedOrder.shippingAddress.phone}
            </div>

            <div style={{ marginBottom: '20px' }}>
              <strong>Items:</strong>
              {selectedOrder.items.map((item) => (
                <div key={item.id} style={{ padding: '10px 0', borderBottom: '1px solid #eee' }}>
                  {item.abaya.name} x{item.quantity} - AED {item.price}
                  {item.isCustom && <span className="badge badge-pending">Custom: {item.customSize}</span>}
                </div>
              ))}
            </div>

            <div style={{ marginBottom: '20px' }}>
              <strong>Subtotal:</strong> AED {selectedOrder.subtotal}<br />
              <strong>Shipping:</strong> AED {selectedOrder.shippingFee}<br />
              <strong>Total:</strong> AED {selectedOrder.total}
            </div>

            <div className="form-group">
              <label>Order Status</label>
              <select
                value={selectedOrder.orderStatus}
                onChange={(e) => setSelectedOrder({ ...selectedOrder, orderStatus: e.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="form-group">
              <label>Payment Status</label>
              <select
                value={selectedOrder.paymentStatus}
                onChange={(e) => setSelectedOrder({ ...selectedOrder, paymentStatus: e.target.value })}
              >
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setSelectedOrder(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={() => updateMutation.mutate({
                  id: selectedOrder.id,
                  data: {
                    orderStatus: selectedOrder.orderStatus,
                    paymentStatus: selectedOrder.paymentStatus
                  }
                })}
              >
                Update Order
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
