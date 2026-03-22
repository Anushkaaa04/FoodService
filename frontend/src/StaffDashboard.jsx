import React, { useState, useEffect } from 'react';
import axios from 'axios';

// MAGIC URL
const API_URL = `http://${window.location.hostname}:5000`;

const StaffDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [allOrdersData, setAllOrdersData] = useState([]); // For Analytics
  const [menu, setMenu] = useState([]);
  const [activeTab, setActiveTab] = useState('orders'); // orders, menu, analytics
  const [isCanteenOpen, setIsCanteenOpen] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', price: '' });
  
  const user = JSON.parse(localStorage.getItem('user'));

  const fetchData = async () => {
    try {
      // Live pending/preparing orders
      const ordersRes = await axios.get(`${API_URL}/orders?role=staff&college_id=${user?.college_id || 1}`);
      setOrders(ordersRes.data.orders);
      
      // All orders for Analytics
      const allOrdersRes = await axios.get(`${API_URL}/orders?role=staff&all=true`);
      setAllOrdersData(allOrdersRes.data.orders);
      
      const menuRes = await axios.get(`${API_URL}/menu?college_id=${user?.college_id || 1}`);
      setMenu(menuRes.data.menu);

      const statusRes = await axios.get(`${API_URL}/canteen/status`);
      setIsCanteenOpen(statusRes.data.is_open);
    } catch (error) { console.error("API Error"); }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000); // 5 sec live sync
    return () => clearInterval(interval);
  }, []);

  const toggleCanteenStatus = async () => {
    await axios.post(`${API_URL}/canteen/status`, { is_open: !isCanteenOpen });
    setIsCanteenOpen(!isCanteenOpen);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    await axios.post(`${API_URL}/menu`, { ...newItem, college_id: user?.college_id || 1 });
    setNewItem({ name: '', price: '' }); fetchData(); alert("Item added!");
  };

  const updateStatus = async (orderId, currentStatus) => {
    let newStatus = currentStatus === 'pending' ? 'preparing' : currentStatus === 'preparing' ? 'ready' : 'completed';
    await axios.put(`${API_URL}/orders/${orderId}`, { status: newStatus });
    fetchData(); 
  };

  const toggleAvailability = async (itemId, currentAvailability) => {
    await axios.put(`${API_URL}/menu/${itemId}`, { is_available: !currentAvailability });
    fetchData(); 
  };

  // --- ANALYTICS CALCULATION ---
  const totalRevenue = allOrdersData.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.total_amount, 0);
  const completedCount = allOrdersData.filter(o => o.status === 'completed').length;
  const pendingCount = allOrdersData.filter(o => o.status !== 'completed').length;

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row font-sans">
      
      {/* SIDEBAR */}
      <div className="w-full md:w-64 bg-slate-900 text-white shadow-xl flex flex-col justify-between">
        <div className="p-6">
          <h1 className="text-2xl font-black mb-8 text-orange-500">Staff Panel</h1>
          
          <button onClick={toggleCanteenStatus} className={`w-full py-4 rounded-xl font-black shadow-lg mb-8 transition-all ${isCanteenOpen ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}>
            {isCanteenOpen ? '🟢 ACCEPTING ORDERS' : '🔴 CLOSED'}
          </button>

          <div className="space-y-3">
            <button onClick={() => setActiveTab('orders')} className={`w-full text-left px-4 py-3 rounded-xl font-bold ${activeTab === 'orders' ? 'bg-slate-800 text-orange-400' : 'text-slate-400 hover:bg-slate-800'}`}>🍳 Kitchen Board</button>
            <button onClick={() => setActiveTab('menu')} className={`w-full text-left px-4 py-3 rounded-xl font-bold ${activeTab === 'menu' ? 'bg-slate-800 text-orange-400' : 'text-slate-400 hover:bg-slate-800'}`}>🍔 Menu Setup</button>
            <button onClick={() => setActiveTab('analytics')} className={`w-full text-left px-4 py-3 rounded-xl font-bold ${activeTab === 'analytics' ? 'bg-slate-800 text-orange-400' : 'text-slate-400 hover:bg-slate-800'}`}>📊 Analytics</button>
          </div>
        </div>
        <div className="p-6">
          <button onClick={() => { localStorage.clear(); window.location.href = '/'; }} className="w-full py-2 bg-slate-800 text-slate-300 rounded-lg hover:text-white">Logout</button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 p-4 md:p-8 overflow-y-auto h-screen">
        
        {/* KITCHEN TAB */}
        {activeTab === 'orders' && (
          <div>
            <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">Live Orders <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-orange-500"></span></span></h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {orders.map(order => (
                <div key={order.id} className={`bg-white p-5 rounded-2xl shadow-sm border-l-8 ${order.status === 'pending' ? 'border-yellow-400' : order.status === 'preparing' ? 'border-blue-500' : 'border-green-500'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-black text-slate-800">#{order.id}</span>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{order.status}</span>
                  </div>
                  <p className="font-bold text-slate-700 text-lg mb-4">{order.items_summary}</p>
                  <button onClick={() => updateStatus(order.id, order.status)} className="w-full bg-slate-900 text-white py-2 rounded-xl font-bold shadow-sm hover:bg-slate-800">
                    {order.status === 'pending' ? 'Accept & Prepare' : order.status === 'preparing' ? 'Mark Ready' : 'Handed Over'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MENU TAB */}
        {activeTab === 'menu' && (
          <div className="max-w-3xl">
            <div className="bg-white p-6 rounded-3xl shadow-sm mb-6">
              <h3 className="font-black text-slate-800 mb-4">Quick Add Item</h3>
              <form onSubmit={handleAddItem} className="flex gap-4">
                <input type="text" required placeholder="Item Name" value={newItem.name} onChange={(e) => setNewItem({...newItem, name: e.target.value})} className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2" />
                <input type="number" required placeholder="Price ₹" value={newItem.price} onChange={(e) => setNewItem({...newItem, price: e.target.value})} className="w-32 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2" />
                <button type="submit" className="bg-orange-500 text-white font-bold px-6 rounded-xl">Add</button>
              </form>
            </div>
            <div className="bg-white rounded-3xl shadow-sm overflow-hidden">
              {menu.map(item => (
                <div key={item.id} className="flex justify-between items-center p-4 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-bold text-slate-800">{item.name}</p>
                    <p className="font-black text-orange-600">₹{item.price}</p>
                  </div>
                  <button onClick={() => toggleAvailability(item.id, item.is_available)} className={`px-4 py-2 rounded-lg text-sm font-bold ${item.is_available ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                    {item.is_available ? 'Mark Sold Out' : 'Mark Available'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ANALYTICS TAB */}
        {activeTab === 'analytics' && (
          <div className="max-w-4xl">
            <h2 className="text-2xl font-black text-slate-800 mb-6">Performance Dashboard</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-500 font-bold text-sm uppercase">Total Revenue</p>
                <p className="text-4xl font-black text-green-600 mt-2">₹{totalRevenue}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-500 font-bold text-sm uppercase">Completed Orders</p>
                <p className="text-4xl font-black text-slate-800 mt-2">{completedCount}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                <p className="text-slate-500 font-bold text-sm uppercase">Active/Pending Orders</p>
                <p className="text-4xl font-black text-orange-500 mt-2">{pendingCount}</p>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
              <h3 className="font-black text-slate-800 mb-4">Recent History Log</h3>
              <div className="space-y-3 max-h-[400px] overflow-y-auto">
                {allOrdersData.map(order => (
                  <div key={order.id} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                    <div>
                      <span className="font-bold text-slate-800 mr-3">#{order.id}</span>
                      <span className="text-sm text-slate-600">{order.items_summary}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-slate-800">₹{order.total_amount}</p>
                      <p className={`text-xs font-bold ${order.status === 'completed' ? 'text-green-600' : 'text-orange-500'}`}>{order.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffDashboard;