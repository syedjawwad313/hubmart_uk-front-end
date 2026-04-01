import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Search, ChevronRight, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import '../styles/index.css';

const AdminOrders = () => {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (!loading) {
            if (!user) {
                navigate('/admin/login');
            } else if (!user.is_staff && !user.is_superuser) {
                navigate('/');
            } else {
                fetchOrders();
            }
        }
    }, [user, loading, navigate]);

    const fetchOrders = async () => {
        try {
            const res = await api.get('/shop/admin/orders/');
            setOrders(res.data);
        } catch (err) {
            console.error("Failed to fetch orders:", err);
        }
    };

    const handleUpdateStatus = async (orderId, newStatus) => {
        setIsUpdating(true);
        try {
            await api.patch(`/shop/admin/orders/${orderId}/`, { status: newStatus });
            // Update local state to reflect change instantly
            setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
            if (selectedOrder && selectedOrder.id === orderId) {
                setSelectedOrder({ ...selectedOrder, status: newStatus });
            }
        } catch (err) {
            console.error("Failed to update status:", err);
            alert("Failed to update status. Please try again.");
        } finally {
            setIsUpdating(false);
        }
    };

    const filteredOrders = orders.filter(order => 
        String(order.id).toLowerCase().includes(search.toLowerCase()) || 
        (order.full_name || '').toLowerCase().includes(search.toLowerCase())
    );

    const getStatusIcon = (status) => {
        switch(status) {
            case 'DELIVERED':
            case 'PAID': return <CheckCircle size={16} style={{ color: '#4caf50' }} />;
            case 'PENDING': 
            case 'PROCESSING':
            case 'SHIPPED': return <Clock size={16} style={{ color: '#ff9800' }} />;
            case 'CANCELLED': return <XCircle size={16} style={{ color: '#f44336' }} />;
            default: return <Clock size={16} />;
        }
    };

    return (
        <div className="fade-in" style={{ padding: '8rem 2rem 4rem', minHeight: '80vh', maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Package style={{ color: '#d4af37' }} /> Order Management
                    </h1>
                    <p style={{ color: 'var(--text-secondary)' }}>View and manage customer orders</p>
                </div>
            </div>

            <div className="glass" style={{ padding: '2rem', borderRadius: '1rem' }}>
                <div style={{ display: 'flex', marginBottom: '1.5rem', background: 'var(--bg-card)', padding: '0.5rem 1rem', borderRadius: '0.5rem', border: '1px solid var(--border)', alignItems: 'center' }}>
                    <Search size={20} style={{ color: 'var(--text-muted)', marginRight: '0.5rem' }} />
                    <input 
                        type="text" 
                        placeholder="Search by Order ID or Customer..." 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', width: '100%', outline: 'none' }}
                    />
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                                <th style={{ padding: '1rem', color: '#d4af37' }}>Order ID</th>
                                <th style={{ padding: '1rem', color: '#d4af37' }}>Customer</th>
                                <th style={{ padding: '1rem', color: '#d4af37' }}>Date</th>
                                <th style={{ padding: '1rem', color: '#d4af37' }}>Status</th>
                                <th style={{ padding: '1rem', color: '#d4af37' }}>Total</th>
                                <th style={{ padding: '1rem', color: '#d4af37', textAlign: 'center' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.length > 0 ? filteredOrders.map(order => (
                                <tr key={order.id} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '1rem', fontWeight: 'bold', color: 'var(--text-main)' }}>ORD-{order.id}</td>
                                    <td style={{ padding: '1rem', color: 'var(--text-main)' }}>{order.full_name}</td>
                                    <td style={{ padding: '1rem', color: 'var(--text-secondary)' }}>{new Date(order.created_at).toLocaleDateString()}</td>
                                    <td style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {getStatusIcon(order.status)}
                                        {order.status}
                                    </td>
                                    <td style={{ padding: '1rem' }}>£{parseFloat(order.total_amount).toFixed(2)}</td>
                                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                                        <button 
                                            className="btn-primary" 
                                            style={{ padding: '0.5rem 1rem', background: 'transparent', border: '1px solid #d4af37', color: '#d4af37', cursor: 'pointer' }}
                                            onClick={() => setSelectedOrder(order)}
                                        >
                                            View <ChevronRight size={16} />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                                        No orders found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {selectedOrder && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="glass" style={{ padding: '2rem', borderRadius: '1rem', width: '90%', maxWidth: '500px', position: 'relative' }}>
                        <button 
                            onClick={() => setSelectedOrder(null)} 
                            style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer' }}
                        >
                            <XCircle size={24} />
                        </button>
                        <h2 style={{ color: '#d4af37', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Package /> Order Details
                        </h2>
                        <div style={{ display: 'grid', gap: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Order ID</span>
                                <strong style={{ color: 'var(--text-main)' }}>ORD-{selectedOrder.id}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Customer</span>
                                <strong style={{ color: 'var(--text-main)' }}>{selectedOrder.full_name} ({selectedOrder.email})</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Date</span>
                                <strong style={{ color: 'var(--text-main)' }}>{new Date(selectedOrder.created_at).toLocaleString()}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem', alignItems: 'center' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Status</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    {getStatusIcon(selectedOrder.status)}
                                    <select 
                                        value={selectedOrder.status}
                                        onChange={(e) => handleUpdateStatus(selectedOrder.id, e.target.value)}
                                        disabled={isUpdating}
                                        style={{ 
                                            background: 'var(--bg-main)', 
                                            color: 'var(--text-main)', 
                                            border: '1px solid var(--border)', 
                                            padding: '0.25rem', 
                                            borderRadius: '0.25rem',
                                            outline: 'none',
                                            cursor: isUpdating ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        <option value="PENDING" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Pending Payment</option>
                                        <option value="PAID" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Paid</option>
                                        <option value="PROCESSING" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Processing</option>
                                        <option value="SHIPPED" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Shipped</option>
                                        <option value="DELIVERED" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Delivered</option>
                                        <option value="CANCELLED" style={{ background: 'var(--bg-main)', color: 'var(--text-main)' }}>Cancelled</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
                                <span style={{ color: '#d4af37', fontSize: '1.2rem' }}>Total</span>
                                <strong style={{ color: '#d4af37', fontSize: '1.2rem' }}>£{parseFloat(selectedOrder.total_amount).toFixed(2)}</strong>
                            </div>
                            
                            {/* Optional: Add a section showing the ordered items if available */}
                            {selectedOrder.items && selectedOrder.items.length > 0 && (
                                <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                                    <span style={{ color: 'var(--text-secondary)', display: 'block', marginBottom: '0.5rem' }}>Items Ordered</span>
                                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                        {selectedOrder.items.map(item => (
                                            <li key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                                                <span>{item.quantity}x {item.product_details?.name || 'Product'}</span>
                                                <span>£{parseFloat(item.price_at_purchase).toFixed(2)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                        </div>
                        <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end' }}>
                            <button 
                                className="btn-primary" 
                                onClick={() => setSelectedOrder(null)}
                                style={{ padding: '0.5rem 1rem' }}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminOrders;
