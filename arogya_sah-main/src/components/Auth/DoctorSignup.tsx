import React, { useState } from 'react';
import { Mail, Phone, Lock, User as UserIcon, Stethoscope } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';

export function DoctorSignup() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (state.doctors.some(d => d.email.toLowerCase() === email.toLowerCase())) {
      setError('An account already exists with this email. Please sign in.');
      return;
    }

    const id = 'doc_' + Date.now();
    const newDoctor = {
      id,
      name,
      email,
      phone,
      password,
      language: state.language,
      specialization: 'General Medicine',
      patients: [],
      licenseNumber: `DOC-${Date.now()}`,
    };

    dispatch({ type: 'ADD_DOCTOR', payload: newDoctor });
    dispatch({ type: 'LOGIN', payload: { id, name, email, userType: 'doctor', language: state.language } as any });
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
          <h2 className="mt-6 text-3xl font-bold text-brand-dark">Doctor Sign Up</h2>
          <p className="mt-2 text-gray-600">Create your doctor account</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-lg space-y-6">
          {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>}

          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input id="name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Dr. John Doe" />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="doctor@hospital.com" />
            </div>
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="e.g., +91 98765 43210" />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="••••••••" />
            </div>
          </div>

          <button type="submit" className="w-full bg-brand-dark text-white py-3 rounded-lg text-lg font-medium hover:bg-opacity-90 transition-colors">Create Account</button>

          <div className="text-center text-sm text-gray-600">
            Already have an account? <Link to="/doctor/login" className="text-brand-dark underline">Sign In</Link>
          </div>
        </form>
      </div>
    </div>
  );
}



