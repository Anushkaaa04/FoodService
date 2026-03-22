import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = `http://${window.location.hostname}:5000`;

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview'); // overview, users, menu
  const [users, setUsers] = useState([]);
  const [menu, setMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  
  const currentUser = JSON.parse(localStorage.getItem('user'));

  const fetchData = async () => {
    try {
      const usersRes = await axios.get(`${API_URL}/admin/users?college_id=${currentUser?.college_id || 1}`);
      setUsers(usersRes.data.users);

      const menuRes = await axios.get(`${API_URL}/menu?college_id=${currentUser?.college_id || 1}`);
      setMenu(menuRes.data.menu);

      const ordersRes = await axios.get(`${API_URL}/orders?role=admin&all=true`);
      setOrders(ordersRes.data.orders);
    } catch (error) { console.error("Error fetching admin data:", error); }
  };

  useEffect(() => { fetchData(); }, []);

  // --- ACTIONS ---
  const changeUserRole = async (userId, newRole) => {
    if(!window.confirm(`Change role to ${newRole}?`)) return;
    try {
      await axios.put(`${API_URL}/admin/users/${userId}`, { role: newRole });
      fetchData(); alert("Role updated successfully!");
    } catch (error) { alert("Failed to update role"); }
  };

  const deleteMenuItem = async (itemId) => {
    if(!window.confirm("Are you sure you want to permanently delete this item?")) return;
    try {
      await axios.delete(`${API_URL}/menu/${itemId}`);
      fetchData(); alert("Item deleted!");
    } catch (error) { alert("Failed to delete item"); }
  };

  // --- ANALYTICS CALCULATIONS ---
  const totalRevenue = orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.total_amount, 0);
  const totalStudents = users.filter(u => u.role === 'student').length;
  const totalStaff = users.filter(u => u.role === 'staff').length;

  return (
    <div className="min-h-screen bg-indigo-50 flex flex-col md:flex-row font-sans">
      
      {/* --- ADMIN SIDEBAR --- */}
      <div className="w-full md:w-72 bg-indigo-900 text-white shadow-2xl flex flex-col justify-between z-10">
        <div className="p-8">
          <div className="flex items-center gap-3 mb-10">
            <span className="text-3xl">🛡️</span>
            <div>
              <h1 className="text-2xl font-black text-indigo-100 tracking-tight">Admin Portal</h1>
              <p className="text-indigo-400 text-xs font-bold uppercase tracking-widest mt-1">Management</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl font-bold transition-all ${activeTab === 'overview' ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-300 hover:bg-indigo-800'}`}>
              <span>📈</span> Overview
            </button>
            <button onClick={() => setActiveTab('users')} className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl font-bold transition-all ${activeTab === 'users' ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-300 hover:bg-indigo-800'}`}>
              <span>👥</span> User Management
            </button>
            <button onClick={() => setActiveTab('menu')} className={`w-full flex items-center gap-3 px-5 py-4 rounded-2xl font-bold transition-all ${activeTab === 'menu' ? 'bg-indigo-600 text-white shadow-lg' : 'text-indigo-300 hover:bg-indigo-800'}`}>
              <span>🍽️</span> Master Menu
            </button>
          </div>
        </div>
        <div className="p-8 border-t border-indigo-800">
          <button onClick={() => { localStorage.clear(); window.location.href = '/'; }} className="w-full py-3 bg-indigo-950 text-indigo-300 font-bold rounded-xl hover:text-white hover:bg-red-500 transition-all">
            Secure Logout
          </button>
        </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <div className="flex-1 p-6 md:p-10 overflow-y-auto h-screen">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="animate-fade-in">
            <h2 className="text-3xl font-black text-indigo-900 mb-8">College Canteen Overview</h2>
            
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-indigo-100 flex flex-col justify-center">
                <p className="text-indigo-400 font-bold text-sm uppercase tracking-wider mb-2">Total Revenue</p>
                <p className="text-4xl font-black text-green-500">₹{totalRevenue}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-indigo-100 flex flex-col justify-center">
                <p className="text-indigo-400 font-bold text-sm uppercase tracking-wider mb-2">Total Orders</p>
                <p className="text-4xl font-black text-indigo-900">{orders.length}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-indigo-100 flex flex-col justify-center">
                <p className="text-indigo-400 font-bold text-sm uppercase tracking-wider mb-2">Students</p>
                <p className="text-4xl font-black text-blue-500">{totalStudents}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-indigo-100 flex flex-col justify-center">
                <p className="text-indigo-400 font-bold text-sm uppercase tracking-wider mb-2">Active Staff</p>
                <p className="text-4xl font-black text-orange-500">{totalStaff}</p>
              </div>
            </div>

            {/* Quick System Status */}
            <div className="bg-indigo-900 rounded-3xl p-8 text-white shadow-lg bg-opacity-95 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]">
              <h3 className="text-xl font-bold mb-2">System Health</h3>
              <p className="text-indigo-200">All services are running smoothly. The database is syncing correctly across all {totalStudents} student devices.</p>
            </div>
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="animate-fade-in max-w-5xl">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black text-indigo-900">User Directory</h2>
              <span className="bg-indigo-100 text-indigo-800 px-4 py-2 rounded-xl font-bold text-sm">Total: {users.length} Users</span>
            </div>
            
            <div className="bg-white rounded-3xl shadow-sm border border-indigo-50 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-indigo-50/50">
                  <tr>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Name</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Email</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Current Role</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50">
                  {users.map(u => (
                    <tr key={u.id} className="hover:bg-indigo-50/30 transition-colors">
                      <td className="p-5 font-bold text-gray-800">{u.username}</td>
                      <td className="p-5 text-gray-500 font-medium">{u.email}</td>
                      <td className="p-5">
                        <span className={`px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : u.role === 'staff' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-5 text-right">
                        <select 
                          value={u.role}
                          onChange={(e) => changeUserRole(u.id, e.target.value)}
                          disabled={u.email === currentUser.email} // Khud ko change na kar de galti se!
                          className="bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-xl focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2 font-bold cursor-pointer disabled:opacity-50"
                        >
                          <option value="student">Student</option>
                          <option value="staff">Canteen Staff</option>
                          <option value="admin">College Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MENU MASTER TAB */}
        {activeTab === 'menu' && (
          <div className="animate-fade-in max-w-5xl">
            <h2 className="text-3xl font-black text-indigo-900 mb-8">Master Menu Control</h2>
            <div className="bg-white rounded-3xl shadow-sm border border-indigo-50 overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-indigo-50/50">
                  <tr>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Item Name</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Category</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50">Price</th>
                    <th className="p-5 font-bold text-indigo-400 text-sm uppercase tracking-wider border-b border-indigo-50 text-right">Danger Zone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-50">
                  {menu.map(item => (
                    <tr key={item.id} className="hover:bg-red-50/30 transition-colors">
                      <td className="p-5 font-bold text-gray-800">{item.name}</td>
                      <td className="p-5 text-gray-500 font-medium">{item.category}</td>
                      <td className="p-5 font-black text-indigo-600">₹{item.price}</td>
                      <td className="p-5 text-right">
                        <button 
                          onClick={() => deleteMenuItem(item.id)}
                          className="bg-white border border-red-200 text-red-600 hover:bg-red-500 hover:text-white px-4 py-2 rounded-xl font-bold text-sm shadow-sm transition-all"
                        >
                          🗑️ Delete Item
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {menu.length === 0 && <p className="text-center p-10 text-gray-400 font-bold">Menu is completely empty.</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;