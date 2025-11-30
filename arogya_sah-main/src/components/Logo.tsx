import React from 'react';
import { Heart } from 'lucide-react';
import LogoImg from '../../Logo.jpg';
import { Link } from 'react-router-dom';

export function Logo({ className }: { className?: string }) {
  return (
    <Link to="/dashboard" className={`flex items-center space-x-3 ${className}`}>
      <img src={LogoImg} alt="Arogya Sahayak" className="w-10 h-10 rounded-lg object-cover" />
      <span className="font-bold text-xl text-brand-dark dark:text-white">Arogya Sahayak</span>
    </Link>
  );
}
