import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '../api';

interface GiftDetails {
  id: string;
  recipientName: string;
  recipientPhone: string;
  message: string | null;
  sizingSubmitted: boolean;
  sizingSubmittedAt: string | null;
  measurements: {
    height: number | null;
    bust: number | null;
    shoulder: number | null;
    sleeve: number | null;
    length: number | null;
    notes: string | null;
  } | null;
}

interface Order {
  id: string;
  userId: string;
  total: number;
  subtotal: number;
  shippingFee: number;
  paymentStatus: string;
  orderStatus: string;
  isGift: boolean;
  createdAt: string;
  user: { name: string; email: string; phone: string };
  shippingAddress: {
    name: string;
    phone: string;
    address: string;
    city: string;
    emirate: string;
    country: string;
  } | null;
  items: {
    id: string;
    quantity: number;
    price: number;
    isCustom: boolean;
    customSize: string;
    abaya: { name: string; images: { url: string }[] };
  }[];
  giftDetails: GiftDetails | null;
}

const hasCustomItems = (order: Order): boolean => {
  return order.items.some(item => item.isCustom);
};

const exportOrdersToCSV = (orders: Order[]) => {
  const headers = [
    'Order ID',
    'Date',
    'Customer Name',
    'Customer Email',
    'Customer Phone',
    'Type',
    'Has Custom Size',
    'Items Count',
    'Subtotal (AED)',
    'Shipping Fee (AED)',
    'Total (AED)',
    'Shipping Country',
    'Shipping City',
    'Payment Status',
    'Order Status',
    'Gift Recipient',
    'Gift Phone'
  ];

  const rows = orders.map(order => [
    order.id,
    new Date(order.createdAt).toLocaleDateString(),
    order.user?.name || 'N/A',
    order.user?.email || '',
    order.user?.phone || '',
    order.isGift ? 'Gift' : 'Regular',
    hasCustomItems(order) ? 'Yes' : 'No',
    order.items.length,
    order.subtotal,
    order.shippingFee,
    order.total,
    order.shippingAddress?.country || 'N/A',
    order.shippingAddress?.city || 'N/A',
    order.paymentStatus,
    order.orderStatus,
    order.giftDetails?.recipientName || '',
    order.giftDetails?.recipientPhone || ''
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `orders_export_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const ORDER_STATUSES = [
  { value: 'pending', label: 'Pending' },
  { value: 'awaiting_measurements', label: 'Awaiting Measurements' },
  { value: 'ready_for_processing', label: 'Ready for Processing' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' }
];

const getStatusBadgeClass = (status: string): string => {
  switch (status) {
    case 'awaiting_measurements':
      return 'badge-awaiting';
    case 'ready_for_processing':
      return 'badge-ready';
    case 'processing':
      return 'badge-processing';
    case 'shipped':
      return 'badge-shipped';
    case 'delivered':
      return 'badge-paid';
    case 'cancelled':
      return 'badge-cancelled';
    default:
      return 'badge-pending';
  }
};

const formatStatus = (status: string): string => {
  return status.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ');
};

export default function Orders() {
  const [statusFilter, setStatusFilter] = useState('');
  const [orderTypeFilter, setOrderTypeFilter] = useState('');
  const [customFilter, setCustomFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', statusFilter, orderTypeFilter, customFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      if (orderTypeFilter) params.append('orderType', orderTypeFilter);
      if (customFilter) params.append('customSize', customFilter);
      const response = await api.get(`/admin/orders?${params}`);
      return response.data as Order[];
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      api.patch(`/admin/orders/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders', statusFilter, orderTypeFilter] });
      setSelectedOrder(null);
    }
  });

  if (isLoading) return <div className="loading">Loading...</div>;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Orders</h2>
        <button
          className="btn btn-primary"
          onClick={() => orders && exportOrdersToCSV(orders)}
          disabled={!orders || orders.length === 0}
        >
          Export CSV
        </button>
      </div>

      <div className="filters" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <select value={orderTypeFilter} onChange={(e) => setOrderTypeFilter(e.target.value)}>
          <option value="">All Orders</option>
          <option value="gift">Gift Orders</option>
          <option value="regular">Regular Orders</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          {ORDER_STATUSES.map(status => (
            <option key={status.value} value={status.value}>{status.label}</option>
          ))}
        </select>
        <select value={customFilter} onChange={(e) => setCustomFilter(e.target.value)}>
          <option value="">All Sizes</option>
          <option value="custom">Custom Size Orders</option>
          <option value="standard">Standard Size Orders</option>
        </select>
      </div>

      <div className="card">
        {orders && orders.length > 0 ? (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Shipping</th>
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
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {order.isGift ? (
                        <span className="badge badge-gift">Gift</span>
                      ) : (
                        <span className="badge badge-regular">Regular</span>
                      )}
                      {hasCustomItems(order) && (
                        <span className="badge badge-custom">Custom</span>
                      )}
                    </div>
                  </td>
                  <td>
                    {order.user?.name || 'N/A'}<br />
                    <small>{order.user?.email || order.user?.phone}</small>
                    {order.isGift && order.giftDetails && (
                      <div style={{ marginTop: '4px' }}>
                        <small style={{ color: '#d4a574' }}>
                          To: {order.giftDetails.recipientName}
                        </small>
                      </div>
                    )}
                  </td>
                  <td>
                    {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>
                      <strong>{order.shippingAddress?.country || 'N/A'}</strong><br />
                      <span style={{ color: '#666' }}>AED {order.shippingFee}</span>
                    </div>
                  </td>
                  <td>AED {order.total}</td>
                  <td>
                    <span className={`badge badge-${order.paymentStatus === 'paid' ? 'paid' : 'pending'}`}>
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(order.orderStatus)}`}>
                      {formatStatus(order.orderStatus)}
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
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <h3>
              Order Details
              {selectedOrder.isGift && (
                <span className="badge badge-gift" style={{ marginLeft: '12px', verticalAlign: 'middle' }}>
                  Gift Order
                </span>
              )}
            </h3>
            
            <div style={{ marginBottom: '20px' }}>
              <strong>Customer (Buyer):</strong> {selectedOrder.user?.name}<br />
              <strong>Contact:</strong> {selectedOrder.user?.email || selectedOrder.user?.phone}
            </div>

            {selectedOrder.isGift && selectedOrder.giftDetails && (
              <div style={{ 
                marginBottom: '20px', 
                padding: '16px', 
                backgroundColor: '#fff8f0', 
                borderRadius: '8px',
                border: '1px solid #d4a574'
              }}>
                <h4 style={{ margin: '0 0 12px 0', color: '#8b6914' }}>Gift Recipient Details</h4>
                <strong>Recipient Name:</strong> {selectedOrder.giftDetails.recipientName}<br />
                <strong>Recipient Phone:</strong> {selectedOrder.giftDetails.recipientPhone}<br />
                {selectedOrder.giftDetails.message && (
                  <>
                    <strong>Gift Message:</strong> {selectedOrder.giftDetails.message}<br />
                  </>
                )}
                <div style={{ marginTop: '12px' }}>
                  <strong>Measurements Status:</strong>{' '}
                  {selectedOrder.giftDetails.sizingSubmitted ? (
                    <span className="badge badge-paid">Submitted</span>
                  ) : (
                    <span className="badge badge-awaiting">Awaiting</span>
                  )}
                </div>
                
                {selectedOrder.giftDetails.measurements && (
                  <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#fff', borderRadius: '4px' }}>
                    <h5 style={{ margin: '0 0 8px 0' }}>Recipient Measurements</h5>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '14px' }}>
                      {selectedOrder.giftDetails.measurements.height && (
                        <div><strong>Height:</strong> {selectedOrder.giftDetails.measurements.height} cm</div>
                      )}
                      {selectedOrder.giftDetails.measurements.bust && (
                        <div><strong>Bust:</strong> {selectedOrder.giftDetails.measurements.bust} cm</div>
                      )}
                      {selectedOrder.giftDetails.measurements.shoulder && (
                        <div><strong>Shoulder:</strong> {selectedOrder.giftDetails.measurements.shoulder} cm</div>
                      )}
                      {selectedOrder.giftDetails.measurements.sleeve && (
                        <div><strong>Sleeve:</strong> {selectedOrder.giftDetails.measurements.sleeve} cm</div>
                      )}
                      {selectedOrder.giftDetails.measurements.length && (
                        <div><strong>Length:</strong> {selectedOrder.giftDetails.measurements.length} cm</div>
                      )}
                    </div>
                    {selectedOrder.giftDetails.measurements.notes && (
                      <div style={{ marginTop: '8px' }}>
                        <strong>Notes:</strong> {selectedOrder.giftDetails.measurements.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {selectedOrder.shippingAddress && (
              <div style={{ marginBottom: '20px' }}>
                <strong>Shipping Address:</strong><br />
                {selectedOrder.shippingAddress.name}<br />
                {selectedOrder.shippingAddress.address}<br />
                {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.emirate}<br />
                {selectedOrder.shippingAddress.country}<br />
                Phone: {selectedOrder.shippingAddress.phone}
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <strong>Items:</strong>
              {selectedOrder.items.map((item) => (
                <div key={item.id} style={{ padding: '10px 0', borderBottom: '1px solid #eee' }}>
                  {item.abaya.name} x{item.quantity} - AED {item.price}
                  {item.isCustom && <span className="badge badge-pending" style={{ marginLeft: '8px' }}>Custom Size</span>}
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
                {ORDER_STATUSES.map(status => (
                  <option key={status.value} value={status.value}>{status.label}</option>
                ))}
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

      <style>{`
        .badge-gift {
          background-color: #d4a574;
          color: #000;
        }
        .badge-regular {
          background-color: #6c757d;
          color: #fff;
        }
        .badge-custom {
          background-color: #8b6914;
          color: #fff;
        }
        .badge-awaiting {
          background-color: #ffc107;
          color: #000;
        }
        .badge-ready {
          background-color: #17a2b8;
          color: #fff;
        }
        .badge-processing {
          background-color: #007bff;
          color: #fff;
        }
        .badge-shipped {
          background-color: #6f42c1;
          color: #fff;
        }
        .badge-cancelled {
          background-color: #dc3545;
          color: #fff;
        }
      `}</style>
    </div>
  );
}
