import React, { useState, useEffect } from 'react';
import axios from 'axios';

// MAGIC URL: Ye phone aur laptop dono pe automatically sahi API link banayega
const API_URL = `http://${window.location.hostname}:5000`; 

const StudentDashboard = () => {
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState({});
  const [isCanteenOpen, setIsCanteenOpen] = useState(false);
  const [myOrders, setMyOrders] = useState([]); 
  const [activeTab, setActiveTab] = useState('menu'); // menu, track, history
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartExpanded, setIsCartExpanded] = useState(false); // Bottom sheet state
  
  const user = JSON.parse(localStorage.getItem('user'));

  const fetchData = async () => {
    try {
      const menuRes = await axios.get(`${API_URL}/menu?college_id=${user?.college_id || 1}`);
      setMenu(menuRes.data.menu);
      const statusRes = await axios.get(`${API_URL}/canteen/status`);
      setIsCanteenOpen(statusRes.data.is_open);
      if (user?.user_id) {
        const ordersRes = await axios.get(`${API_URL}/orders?role=student&user_id=${user.user_id}`);
        setMyOrders(ordersRes.data.orders);
      }
    } catch (error) { console.error("API Error"); }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  // --- CART MANAGEMENT ---
  const updateQuantity = (item, delta) => {
    setCart(prev => {
      const currentQty = prev[item.id]?.quantity || 0;
      const newQty = currentQty + delta;
      
      if (newQty <= 0) {
        const newCart = { ...prev };
        delete newCart[item.id];
        if (Object.keys(newCart).length === 0) setIsCartExpanded(false); // Close if empty
        return newCart;
      }
      return { ...prev, [item.id]: { ...item, quantity: newQty } };
    });
  };

  const calculateTotal = () => Object.values(cart).reduce((total, item) => total + (item.price * item.quantity), 0);
  const cartItemCount = Object.values(cart).reduce((acc, curr) => acc + curr.quantity, 0);

  const placeOrder = async () => {
    if (!isCanteenOpen) return alert("Canteen is closed!");
    const itemsSummary = Object.values(cart).map(item => `${item.quantity}x ${item.name}`).join(', ');
    try {
      await axios.post(`${API_URL}/orders`, { user_id: user.user_id, items_summary: itemsSummary, total_amount: calculateTotal() });
      alert("🎉 Order Placed!");
      setCart({}); setIsCartExpanded(false); setActiveTab('track'); fetchData();
    } catch (error) { alert("Failed to place order."); }
  };

  const activeOrders = myOrders.filter(o => o.status !== 'completed');
  const pastOrders = myOrders.filter(o => o.status === 'completed');
  
  const filteredMenu = menu.filter(item => item.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="min-h-screen bg-gray-50 pb-40 font-sans">
      
      {/* HEADER & SEARCH */}
      <div className="bg-gradient-to-r from-orange-500 to-amber-500 rounded-b-[30px] shadow-md p-5 pt-8 text-white">
        <div className="flex justify-between items-center mb-5">
          <div><p className="text-orange-100 text-sm">Deliver to</p><h1 className="text-xl font-bold">{user?.username} (Campus) 📍</h1></div>
          <button onClick={() => { localStorage.clear(); window.location.href = '/'; }} className="bg-white/20 px-3 py-1.5 rounded-full text-xs font-bold">Logout</button>
        </div>
        {activeTab === 'menu' && (
          <div className="relative">
            <input type="text" placeholder="Search for Vada Pav, Coffee..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full bg-white text-gray-800 rounded-2xl py-3 px-4 pl-10 focus:outline-none shadow-inner" />
            <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
          </div>
        )}
      </div>

      {/* TOP TABS */}
      <div className="flex justify-center gap-2 mt-4 px-4">
        {['menu', 'track', 'history'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`flex-1 py-2 rounded-xl text-sm font-bold capitalize transition-all ${activeTab === tab ? 'bg-orange-600 text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200'}`}>
            {tab === 'track' && activeOrders.length > 0 ? `Track (${activeOrders.length}) 🛵` : tab}
          </button>
        ))}
      </div>

      <div className="px-4 mt-6">
        {/* --- MENU TAB --- */}
        {activeTab === 'menu' && (
          <>
            {!isCanteenOpen && <div className="bg-red-50 text-red-600 p-3 rounded-xl mb-4 text-center font-bold text-sm border border-red-100 animate-pulse">🔴 Ordering is currently paused by Canteen.</div>}
            
            <div className="grid grid-cols-1 gap-4">
              {filteredMenu.map((item) => (
                <div key={item.id} className={`bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between ${!isCanteenOpen && 'opacity-60'}`}>
                  <div>
                    <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md mb-1 inline-block border border-green-200">⊡ Veg</span>
                    <h3 className="font-bold text-gray-800">{item.name}</h3>
                    <p className="font-extrabold text-gray-600 text-sm mt-1">₹{item.price}</p>
                  </div>
                  
                  {!item.is_available ? <span className="text-xs text-red-500 font-bold bg-red-50 px-2 py-1 rounded-md">Sold Out</span> : 
                    cart[item.id] ? (
                      <div className="flex items-center gap-3 bg-orange-50 rounded-xl px-2 py-1 border border-orange-200">
                        <button onClick={() => updateQuantity(item, -1)} className="w-6 h-6 bg-white text-orange-600 font-bold rounded-md shadow-sm">-</button>
                        <span className="font-bold text-orange-800 text-sm">{cart[item.id].quantity}</span>
                        <button onClick={() => updateQuantity(item, 1)} className="w-6 h-6 bg-orange-500 text-white font-bold rounded-md shadow-sm">+</button>
                      </div>
                    ) : (
                      <button disabled={!isCanteenOpen} onClick={() => updateQuantity(item, 1)} className="bg-orange-100 text-orange-600 px-6 py-2 rounded-xl font-bold shadow-sm hover:bg-orange-200 transition-colors">ADD</button>
                    )
                  }
                </div>
              ))}
            </div>
          </>
        )}

        {/* --- TRACK TAB (Live Orders) --- */}
        {activeTab === 'track' && (
          <div className="space-y-4">
            {activeOrders.length === 0 ? <p className="text-center text-gray-400 mt-10">No active orders.</p> : activeOrders.map(order => (
              <div key={order.id} className="bg-white p-5 rounded-3xl shadow-md border border-gray-100 relative">
                <div className="flex justify-between border-b pb-3 mb-3">
                  <span className="font-bold text-gray-500">Order #{order.id}</span>
                  <span className="font-black text-gray-800">₹{order.total_amount}</span>
                </div>
                <p className="font-bold text-gray-800 mb-4">{order.items_summary}</p>
                <div className="bg-blue-50 p-4 rounded-2xl flex items-center gap-3">
                  <span className="text-2xl">{order.status === 'pending' ? '⏳' : order.status === 'preparing' ? '🔥' : '✅'}</span>
                  <div>
                    <p className="font-bold text-blue-900 capitalize">{order.status}</p>
                    <p className="text-xs text-blue-700">{order.status === 'ready' ? 'Food is ready! Pick it up.' : 'Staff is working on your order.'}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* --- HISTORY TAB --- */}
        {activeTab === 'history' && (
          <div className="space-y-4">
            {pastOrders.length === 0 ? <p className="text-center text-gray-400 mt-10">No past orders.</p> : pastOrders.map(order => (
              <div key={order.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 opacity-80">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-xs font-bold text-gray-400">{order.date}</span>
                  <span className="text-xs font-bold bg-green-100 text-green-700 px-2 py-1 rounded">Completed</span>
                </div>
                <p className="font-bold text-gray-700">{order.items_summary}</p>
                <p className="font-black text-gray-500 mt-1">₹{order.total_amount}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- EXPANDABLE CART BOTTOM SHEET --- */}
      {cartItemCount > 0 && activeTab === 'menu' && (
        <>
          {/* Cart Overlay */}
          {isCartExpanded && <div className="fixed inset-0 bg-black/50 z-40 backdrop-blur-sm transition-opacity" onClick={() => setIsCartExpanded(false)}></div>}
          
          <div className={`fixed bottom-0 left-0 right-0 bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.2)] z-50 transition-transform duration-300 ${isCartExpanded ? 'translate-y-0' : 'translate-y-[calc(100%-80px)]'}`}>
            
            {/* The Clickable Header (Always visible) */}
            <div onClick={() => setIsCartExpanded(!isCartExpanded)} className="h-[80px] px-6 flex justify-between items-center cursor-pointer bg-gradient-to-r from-orange-600 to-amber-600 rounded-t-3xl text-white">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 px-3 py-1 rounded-lg font-bold">{cartItemCount} Items</div>
                <span className="font-black text-xl">₹{calculateTotal()}</span>
              </div>
              <div className="font-bold flex items-center gap-2">View Cart {isCartExpanded ? '🔽' : '🔼'}</div>
            </div>

            {/* Expanded Content (List of items) */}
            <div className="p-6 max-h-[50vh] overflow-y-auto">
              <h3 className="font-bold text-gray-800 mb-4 border-b pb-2">Your Order Summary</h3>
              <div className="space-y-4 mb-6">
                {Object.values(cart).map(item => (
                  <div key={item.id} className="flex justify-between items-center">
                    <div className="flex-1">
                      <p className="font-bold text-gray-800 text-sm">{item.name}</p>
                      <p className="text-gray-500 text-xs">₹{item.price} x {item.quantity}</p>
                    </div>
                    <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-2 py-1 border">
                      <button onClick={() => updateQuantity(item, -1)} className="text-red-500 font-bold px-2">-</button>
                      <span className="font-bold text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item, 1)} className="text-green-500 font-bold px-2">+</button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={placeOrder} disabled={!isCanteenOpen} className={`w-full text-white font-bold text-lg py-4 rounded-2xl shadow-lg flex justify-center items-center gap-2 transition-all ${isCanteenOpen ? 'bg-orange-600 hover:bg-orange-700 active:scale-95' : 'bg-gray-400'}`}>
                {isCanteenOpen ? 'Place Order & Pay' : 'Canteen Closed'} 🚀
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default StudentDashboard;