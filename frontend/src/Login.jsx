import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import SeedData from './SeedData'; 

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/login', { email, password });
      localStorage.setItem('user', JSON.stringify(response.data));
      // Is block ko replace karo:
      // Is logic se jo jis role ka hai, wahi jayega
      if (response.data.role === 'student') {
        navigate('/student');
      } else if (response.data.role === 'staff') {
        navigate('/staff');
      } else if (response.data.role === 'admin') {
        navigate('/admin'); // Admin Panel Routing
      } else {
        alert("Super Admin dashboard abhi banana baaki hai!");
      }
    } catch (err) {
      setError('Invalid email or password. Try again.');
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 via-white to-amber-100 flex flex-col justify-center py-12 px-6 lg:px-8 relative overflow-hidden">
      
      {/* Decorative Background Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-orange-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-amber-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="text-center">
          <span className="text-5xl">🍔</span>
          <h2 className="mt-4 text-center text-3xl font-extrabold text-gray-900 tracking-tight">
            Craving Something?
          </h2>
          <p className="mt-2 text-center text-sm text-gray-500 font-medium">
            Skip the line. Pre-order your campus meals.
          </p>
        </div>

        <div className="mt-8 bg-white/80 backdrop-blur-xl py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-white/50">
          <form className="space-y-6" onSubmit={handleLogin}>
            {error && <div className="bg-red-50 text-red-500 p-3 rounded-xl text-sm text-center font-medium">{error}</div>}
            
            <div>
              <label className="block text-sm font-semibold text-gray-700">College Email</label>
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="mt-2 w-full border-0 bg-gray-50/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-inner transition-all"
                placeholder="you@student.com"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700">Password</label>
              <input
                type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="mt-2 w-full border-0 bg-gray-50/50 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-orange-500 shadow-inner transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit" disabled={isLoading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-lg text-sm font-bold text-white bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 transform transition-all hover:-translate-y-1 active:scale-95 disabled:opacity-70"
            >
              {isLoading ? 'Signing in...' : 'Sign In 👉'}
            </button>
          </form>
        </div>
        <div className="mt-6"><SeedData /></div>
      </div>
    </div>
  );
};

export default Login;