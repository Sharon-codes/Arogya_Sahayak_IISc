import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Phone, Heart } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export function Signup() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const [patientId, setPatientId] = useState('');
  const [patientExists, setPatientExists] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    gender: 'prefer_not_to_say',
    carePartnerName: '',
    carePartnerCountryCode: '+91',
    carePartnerPhone: '',
  });

  useEffect(() => {
    if (patientId) {
      const user = state.users.find(u => u.id === patientId && u.userType === 'patient');
      if (user) {
        if (user.isProfileComplete) {
          setError('This Patient ID is already registered. Please log in.');
          setPatientExists(false);
        } else {
          setPatientExists(true);
          setFormData(prev => ({ ...prev, name: user.name }));
          setError('');
        }
      } else {
        setPatientExists(false);
        setError('Invalid Patient ID. Please get a valid ID from your doctor.');
      }
    } else {
      setPatientExists(null);
      setError('');
    }
  }, [patientId, state.users]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientExists) {
      setError('Please enter a valid Patient ID provided by your doctor.');
      return;
    }

    // Validate name fields (letters and spaces only)
    if (!/^([A-Za-z ]+)$/.test(formData.name.trim())) {
      setError('Name can contain letters and spaces only.');
      return;
    }
    if (!/^([A-Za-z ]+)$/.test(formData.carePartnerName.trim())) {
      setError('Care Partner name can contain letters and spaces only.');
      return;
    }
    // Validate country code: + followed by digits
    if (!/^\+[0-9]+$/.test(formData.carePartnerCountryCode.trim())) {
      setError('Country code must start with + and contain digits only.');
      return;
    }
    // Validate phone number based on country (no spaces, digits only)
    const phoneDigits = (formData.carePartnerPhone || '').replace(/\D+/g, '');
    const tentative = `${formData.carePartnerCountryCode.trim()}${phoneDigits}`;
    const pn = parsePhoneNumberFromString(tentative);
    if (!pn || !pn.isValid()) {
      setError('Please enter a valid care partner phone number for the selected country.');
      return;
    }

    const existingUser = state.users.find(u => u.id === patientId)!;
    const carePartnerPhone = pn.number; // E.164 format

    const updatedUser = {
      ...existingUser,
      ...formData,
      age: formData.age ? parseInt(formData.age) : undefined,
      password: formData.password,
      carePartnerName: formData.carePartnerName,
      carePartnerPhone,
      isProfileComplete: true,
    };

    dispatch({ type: 'UPDATE_USER', payload: updatedUser });
    dispatch({ type: 'LOGIN', payload: updatedUser });
    
    navigate('/dashboard');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'name' || name === 'carePartnerName') {
      // Allow letters and spaces only
      const sanitized = value.replace(/[^A-Za-z ]+/g, '');
      setFormData(prev => ({ ...prev, [name]: sanitized }));
      return;
    }
    if (name === 'carePartnerPhone') {
      // Remove whitespace and non-digits
      const digitsOnly = value.replace(/\D+/g, '');
      setFormData(prev => ({ ...prev, [name]: digitsOnly }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="min-h-screen bg-brand-background flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center"><div className="w-16 h-16 bg-brand-dark rounded-2xl flex items-center justify-center"><Heart className="w-8 h-8 text-white" /></div></div>
          <h2 className="mt-6 text-3xl font-bold text-brand-dark">Create Patient Account</h2>
          <p className="mt-2 text-gray-600">Complete your registration</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-lg space-y-6">
          {error && <p className="text-red-500 text-sm text-center">{error}</p>}
          <div>
            <label htmlFor="patientId" className="block text-sm font-medium text-gray-700 mb-2">Patient ID *</label>
            <div className="relative"><User className="absolute left-3 top-3 h-5 w-5 text-gray-400" /><input id="patientId" type="text" required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Enter ID from your doctor" /></div>
          </div>

          {patientExists && (
            <>
              <div><label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label><div className="relative"><User className="absolute left-3 top-3 h-5 w-5 text-gray-400" /><input id="name" name="name" type="text" required value={formData.name} onChange={handleChange} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Enter your full name" /></div></div>
              <div><label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">Email Address *</label><div className="relative"><Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" /><input id="email" name="email" type="email" required value={formData.email} onChange={handleChange} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Enter your email" /></div></div>
              <div><label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">Create Password *</label><div className="relative"><Lock className="absolute left-3 top-3 h-5 w-5 text-gray-400" /><input id="password" name="password" type="password" required value={formData.password} onChange={handleChange} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Create a secure password" /></div></div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-gray-700 mb-2">Age *</label>
                  <input id="age" name="age" type="number" required value={formData.age} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Age" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
                  <select name="gender" required value={formData.gender} onChange={(e) => setFormData(prev => ({ ...prev, gender: e.target.value as any }))} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg">
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="transgender">Transgender</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              {/* Care Partner Details */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Care Partner Name *</label>
                  <input name="carePartnerName" required value={formData.carePartnerName} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Full name" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Country Code *</label>
                    <select name="carePartnerCountryCode" required value={formData.carePartnerCountryCode} onChange={(e) => setFormData(prev => ({ ...prev, carePartnerCountryCode: e.target.value }))} className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg">
                      {[
                        '+1','+7','+20','+27','+30','+31','+32','+33','+34','+36','+39','+40','+41','+43','+44','+45','+46','+47','+48','+49',
                        '+51','+52','+53','+54','+55','+56','+57','+58','+60','+61','+62','+63','+64','+65','+66','+81','+82','+84','+86','+90',
                        '+91','+92','+93','+94','+95','+98','+211','+212','+213','+216','+218','+220','+221','+222','+223','+224','+225','+226','+227','+228','+229','+230','+231','+232','+233','+234','+235','+236','+237','+238','+239','+240','+241','+242','+243','+244','+245','+246','+248','+249','+250','+251','+252','+253','+254','+255','+256','+257','+258','+260','+261','+262','+263','+264','+265','+266','+267','+268','+269',
                        '+350','+351','+352','+353','+354','+355','+356','+357','+358','+359','+370','+371','+372','+373','+374','+375','+376','+377','+378','+380','+381','+382','+383','+385','+386','+387','+389','+420','+421','+423','+500','+501','+502','+503','+504','+505','+506','+507','+508','+509','+590','+591','+592','+593','+594','+595','+596','+597','+598','+599','+670','+672','+673','+674','+675','+676','+677','+678','+679','+680','+681','+682','+683','+685','+686','+687','+688','+689','+690','+691','+692','+850','+852','+853','+855','+856','+870','+871','+872','+873','+874','+878','+880','+886','+960','+961','+962','+963','+964','+965','+966','+967','+968','+970','+971','+972','+973','+974','+975','+976','+977','+992','+993','+994','+995','+996','+998'
                      ].map(code => (
                        <option key={code} value={code}>{code}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Care Partner Phone *</label>
                    <div className="relative"><Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" /><input name="carePartnerPhone" required type="tel" value={formData.carePartnerPhone} onChange={handleChange} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Number without country code" /></div>
                  </div>
                </div>
              </div>
              <button type="submit" className="w-full bg-brand-dark text-white py-3 rounded-lg text-lg font-medium hover:bg-opacity-90 transition-colors">Create Account</button>
            </>
          )}

          <div className="text-center"><span className="text-gray-600">Already have an account? </span><Link to="/login" className="text-brand-medium hover:text-brand-dark font-medium">Sign in</Link></div>
        </form>
      </div>
    </div>
  );
}
