import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User as UserIcon, Stethoscope, Shield, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Doctor } from '../../types';

export function DoctorLogin() {
  const [email, setEmail] = useState('khushi@arogyasahayak.com'); // Pre-filled for Demo
  const [password, setPassword] = useState('password123'); // Pre-filled for Demo
  const [error, setError] = useState('');
  const { state, dispatch } = useApp();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const doctor = state.doctors.find(d => d.email.toLowerCase() === email.toLowerCase());
    if (!doctor) {
      setError('No account found. Please sign up.');
      return;
    }
    if (doctor.password && doctor.password !== password) {
      setError('Invalid credentials.');
      return;
    }

    // Log the user in
    dispatch({
      type: 'LOGIN',
      payload: {
        id: doctor.id,
        name: doctor.name,
        email: doctor.email,
        userType: 'doctor',
      },
    });

    // Ensure navigation happens immediately after login
    navigate('/doctor/dashboard');
  };

  return (
    <div className="min-h-screen bg-brand-background flex items-center justify-center px-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-brand-dark rounded-2xl flex items-center justify-center">
              <Stethoscope className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-bold text-brand-dark">
            Doctor Portal
          </h2>
          <p className="mt-2 text-gray-600">
            Arogya Sahayak Healthcare Platform
          </p>

          {/* Demo Banner */}
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
            <strong>Demo Mode Enabled</strong><br />
            Login details are pre-filled for <strong>Dr. Khushi Mhamane</strong>.
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-lg space-y-6">
          <div className="grid grid-cols-3 gap-6 justify-items-center">
            <Link to="/login" className="group flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-700 group-hover:bg-brand-dark group-hover:text-white flex items-center justify-center transition-colors">
                <UserIcon className="w-6 h-6" />
              </div>
              <span className="mt-2 text-sm text-gray-800">Patient</span>
            </Link>
            <Link to="/care-partner/login" className="group flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-700 group-hover:bg-brand-dark group-hover:text-white flex items-center justify-center transition-colors">
                <Users className="w-6 h-6" />
              </div>
              <span className="mt-2 text-sm text-gray-800">Care Partner</span>
            </Link>
            <Link to="/doctor/login" className="group flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-brand-dark text-white flex items-center justify-center">
                <Stethoscope className="w-6 h-6" />
              </div>
              <span className="mt-2 text-sm text-gray-800">Doctor</span>
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center justify-center space-x-2 text-brand-medium">
              <Shield className="w-5 h-5" />
              <span className="text-sm font-medium">Secure Doctor Login</span>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg"
                  placeholder="doctor@hospital.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>}

            <button type="submit" className="w-full bg-brand-dark text-white py-3 rounded-lg text-lg font-medium hover:bg-opacity-90 transition-colors">Sign In as Doctor</button>

            <div className="text-center text-sm text-gray-600">
              Don’t have an account? <Link to="/doctor/signup" className="text-brand-dark underline">Sign Up</Link>
            </div>

            <div className="text-center text-sm text-gray-600">Patients and Care Partners can switch above.</div>
          </form>
        </div>
      </div>
    </div>
  );
}
