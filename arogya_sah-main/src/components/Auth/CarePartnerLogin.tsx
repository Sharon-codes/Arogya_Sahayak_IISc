import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Phone, Users, Heart, Stethoscope, User as UserIcon } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

export function CarePartnerLogin() {
  const { state, dispatch } = useApp();
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('9876543210'); // Pre-filled for Demo
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const tentative = `${countryCode}${phone.replace(/\D+/g, '')}`;
    const pn = parsePhoneNumberFromString(tentative);
    if (!pn || !pn.isValid()) {
      setError('Please enter a valid phone number for the selected country.');
      return;
    }
    const e164 = pn.number;
    const patient = state.users.find(u => u.userType === 'patient' && u.carePartnerPhone && u.carePartnerPhone === e164);
    if (!patient) {
      setError('No patient has granted access to this number.');
      return;
    }

    const carePartnerUser = {
      id: e164,
      name: patient.carePartnerName || 'Care Partner',
      userType: 'carePartner' as const,
      linkedPatientId: patient.id,
      language: state.language,
    };
    // Add to users list if not present
    if (!state.users.some(u => u.id === carePartnerUser.id && u.userType === 'carePartner')) {
      // Store minimal profile
      dispatch({ type: 'ADD_PATIENT', payload: { patient: carePartnerUser as any, doctorId: '' } });
    }
    dispatch({ type: 'LOGIN', payload: carePartnerUser as any });
    navigate('/care-partner/dashboard');
  };

  return (
    <div className="min-h-screen bg-brand-background flex items-center justify-center px-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center"><div className="w-16 h-16 bg-brand-dark rounded-2xl flex items-center justify-center"><Heart className="w-8 h-8 text-white" /></div></div>
          <h2 className="mt-6 text-3xl font-bold text-brand-dark">Care Partner Access</h2>
          <p className="mt-2 text-gray-600">Sign in using your phone number</p>

          {/* Demo Banner */}
          <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
            <strong>Demo Mode Enabled</strong><br />
            Details are pre-filled for <strong>Dominic</strong> (Care Partner).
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
              <div className="w-16 h-16 rounded-full bg-brand-dark text-white flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <span className="mt-2 text-sm text-gray-800">Care Partner</span>
            </Link>
            <Link to="/doctor/login" className="group flex flex-col items-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 text-gray-700 group-hover:bg-brand-dark group-hover:text-white flex items-center justify-center transition-colors">
                <Stethoscope className="w-6 h-6" />
              </div>
              <span className="mt-2 text-sm text-gray-800">Doctor</span>
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
              <div className="grid grid-cols-3 gap-3">
                <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg">
                  {['+1', '+7', '+20', '+27', '+30', '+31', '+32', '+33', '+34', '+36', '+39', '+40', '+41', '+43', '+44', '+45', '+46', '+47', '+48', '+49',
                    '+51', '+52', '+53', '+54', '+55', '+56', '+57', '+58', '+60', '+61', '+62', '+63', '+64', '+65', '+66', '+81', '+82', '+84', '+86', '+90',
                    '+91', '+92', '+93', '+94', '+95', '+98', '+211', '+212', '+213', '+216', '+218', '+220', '+221', '+222', '+223', '+224', '+225', '+226', '+227', '+228', '+229', '+230', '+231', '+232', '+233', '+234', '+235', '+236', '+237', '+238', '+239', '+240', '+241', '+242', '+243', '+244', '+245', '+246', '+248', '+249', '+250', '+251', '+252', '+253', '+254', '+255', '+256', '+257', '+258', '+260', '+261', '+262', '+263', '+264', '+265', '+266', '+267', '+268', '+269',
                    '+350', '+351', '+352', '+353', '+354', '+355', '+356', '+357', '+358', '+359', '+370', '+371', '+372', '+373', '+374', '+375', '+376', '+377', '+378', '+380', '+381', '+382', '+383', '+385', '+386', '+387', '+389', '+420', '+421', '+423', '+500', '+501', '+502', '+503', '+504', '+505', '+506', '+507', '+508', '+509', '+590', '+591', '+592', '+593', '+594', '+595', '+596', '+597', '+598', '+599', '+670', '+672', '+673', '+674', '+675', '+676', '+677', '+678', '+679', '+680', '+681', '+682', '+683', '+685', '+686', '+687', '+688', '+689', '+690', '+691', '+692', '+850', '+852', '+853', '+855', '+856', '+870', '+871', '+872', '+873', '+874', '+878', '+880', '+886', '+960', '+961', '+962', '+963', '+964', '+965', '+966', '+967', '+968', '+970', '+971', '+972', '+973', '+974', '+975', '+976', '+977', '+992', '+993', '+994', '+995', '+996', '+998'].map(code => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                </select>
                <div className="col-span-2 relative">
                  <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D+/g, ''))} className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-medium focus:border-transparent text-lg" placeholder="Number without country code" />
                </div>
              </div>
            </div>
            <button type="submit" className="w-full bg-brand-dark text-white py-3 rounded-lg text-lg font-medium hover:bg-opacity-90 transition-colors flex items-center justify-center"><Users className="w-5 h-5 mr-2" /> Sign In as Care Partner</button>
            <div className="text-center text-sm text-gray-600">Access is only available if a patient has shared with you.</div>
          </form>
        </div>
      </div>
    </div>
  );
}


