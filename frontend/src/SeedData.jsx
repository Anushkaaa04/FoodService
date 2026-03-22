import React, { useState } from 'react';
import axios from 'axios';

const SeedData = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const seedDatabase = async () => {
    setLoading(true);
    setMessage('Injecting data... please wait.');

    try {
      // 1. Register a Student
      await axios.post('http://localhost:5000/register', {
        username: 'Anushka Patil',
        email: 'anushka@student.com',
        password: 'password123',
        role: 'student',
        college_id: 1
      });

      // 2. Register Canteen Staff
      await axios.post('http://localhost:5000/register', {
        username: 'Canteen Admin',
        email: 'staff@canteen.com',
        password: 'password123',
        role: 'staff',
        college_id: 1
      });

      // 3. Add Menu Items 
      const menuItems = [
        { name: 'Vada Pav', description: 'Garam Garam Mumbai special Vada Pav', price: 15 },
        { name: 'Misal Pav', description: 'Spicy Misal with 2 Pav', price: 50 },
        { name: 'Cold Coffee', description: 'Chilled thick coffee', price: 40 },
        { name: 'Veg Thali', description: 'Dal, Roti, Sabzi, Rice, Papad', price: 80 },
        { name: 'Samosa', description: 'Crispy Samosa with Chutney', price: 20 }
      ];

      for (let item of menuItems) {
        await axios.post('http://localhost:5000/menu', item);
      }

      setMessage('✅ Success! Database is seeded. You can now login.');
    } catch (error) {
      setMessage('❌ Error: Data might already exist, or backend is not running.');
      console.error(error);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-md mx-auto mt-8 p-6 bg-blue-50 border border-blue-200 rounded-xl text-center">
      <h2 className="text-lg font-bold text-blue-800 mb-2">Developer Tools</h2>
      <p className="text-sm text-gray-600 mb-4">Click below to add test users and a menu to the database.</p>
      <button
        onClick={seedDatabase}
        disabled={loading}
        className="w-full bg-blue-600 text-white font-bold py-2 px-4 rounded-lg shadow hover:bg-blue-700 transition-all disabled:bg-gray-400"
      >
        {loading ? 'Adding Data...' : '🚀 Inject Seed Data'}
      </button>
      {message && <p className="mt-4 text-sm font-medium text-gray-800">{message}</p>}
    </div>
  );
};

export default SeedData;