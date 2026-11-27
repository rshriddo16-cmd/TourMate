
import React from 'react';
import { Compass, Menu, User, Bell, Search } from 'lucide-react';

interface HeaderProps {
  onNavigate: (view: 'landing' | 'planning' | 'dashboard') => void;
}

const Header: React.FC<HeaderProps> = ({ onNavigate }) => {
  return (
    <header className="sticky top-0 z-50 bg-[#fcf9f5]/90 backdrop-blur-md border-b border-orange-100/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <div 
            className="flex items-center gap-3 cursor-pointer group" 
            onClick={() => onNavigate('landing')}
          >
            <div className="bg-[#e37e5f] p-2 rounded-xl group-hover:rotate-12 transition-transform">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-serif font-bold tracking-tight text-slate-800">
              Tourmate
            </span>
          </div>
          
          <nav className="hidden md:flex items-center gap-10">
            <button onClick={() => onNavigate('landing')} className="text-slate-600 hover:text-[#e37e5f] text-sm font-semibold tracking-wide transition uppercase">Destination</button>
            <button onClick={() => onNavigate('planning')} className="text-slate-600 hover:text-[#e37e5f] text-sm font-semibold tracking-wide transition uppercase">Itinerary</button>
            <button onClick={() => onNavigate('dashboard')} className="text-slate-600 hover:text-[#e37e5f] text-sm font-semibold tracking-wide transition uppercase">Inspiration</button>
          </nav>

          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-[#e37e5f] transition">
              <Search className="w-5 h-5" />
            </button>
            <button className="hidden sm:block px-6 py-2.5 bg-slate-900 text-white rounded-full text-sm font-bold hover:bg-[#e37e5f] transition-colors">
              Sign In
            </button>
            <button className="md:hidden p-2 text-slate-600">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
