
import React from 'react';
import { Sparkles, Map as MapIcon, Compass, Plane, ArrowRight } from 'lucide-react';

interface HeroProps {
  onStartPlanning: () => void;
}

const Hero: React.FC<HeroProps> = ({ onStartPlanning }) => {
  return (
    <div className="relative overflow-hidden pt-16 pb-24 md:pt-24 md:pb-32">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div className="text-left max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-[#e37e5f] text-[10px] font-extrabold mb-6 tracking-[0.2em] uppercase">
               Explore Bangladesh
            </div>
            <h1 className="text-7xl md:text-8xl font-serif font-bold text-slate-900 leading-[1.05] mb-8 tracking-tighter">
              Discover the <br />
              <span className="relative">
                World's Hidden
                <div className="absolute -bottom-2 left-0 right-0 h-2 bg-orange-100/60 -rotate-1"></div>
              </span> <br />
              Wonders
            </h1>
            <p className="text-slate-500 text-lg md:text-xl leading-relaxed mb-10 font-medium italic">
              Find the unique moments and hidden gems that ignite unforgettable experiences. 
              From the tea gardens of Sylhet to the beaches of Cox's Bazar, we help you uncover the spark that turns every trip into a story.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <button
                onClick={onStartPlanning}
                className="w-full sm:w-auto px-10 py-5 bg-[#e37e5f] text-white text-lg font-bold rounded-full hover:bg-[#d16d4f] transition-all shadow-xl shadow-orange-200 transform hover:-translate-y-1 flex items-center justify-center gap-3"
              >
                Plan your trip <ArrowRight className="w-5 h-5" />
              </button>
              <button className="px-8 py-5 border border-slate-200 text-slate-600 font-bold rounded-full hover:bg-white transition flex items-center gap-2">
                Explore destinations
              </button>
            </div>

            <div className="mt-16 flex items-center gap-10">
               <div className="flex -space-x-3">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="w-12 h-12 rounded-full border-4 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                      U{i}
                    </div>
                  ))}
               </div>
               <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  Joined by <span className="text-slate-900">12,000+</span> explorers this month
               </p>
            </div>
          </div>

          <div className="relative h-[600px] w-full flex items-center justify-center">
            {/* The "Flow of Bangladesh" Abstract Visual - No Images used */}
            <div className="absolute inset-0 flex items-center justify-center">
              <svg viewBox="0 0 500 500" className="w-full h-full opacity-80">
                <defs>
                  <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{stopColor: '#fef3c7', stopOpacity: 1}} />
                    <stop offset="100%" style={{stopColor: '#fff7ed', stopOpacity: 1}} />
                  </linearGradient>
                  <linearGradient id="grad2" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" style={{stopColor: '#ffedd5', stopOpacity: 0.8}} />
                    <stop offset="100%" style={{stopColor: '#ffedd5', stopOpacity: 0.2}} />
                  </linearGradient>
                </defs>
                
                {/* Layered Waves suggesting hills/sea */}
                <path d="M0,400 C150,350 350,450 500,380 L500,500 L0,500 Z" fill="#fff7ed" />
                <path d="M0,350 C100,280 300,380 500,300 L500,500 L0,500 Z" fill="#ffedd5" className="animate-float" style={{animationDuration: '7s'}} />
                <path d="M0,420 C200,380 400,430 500,400 L500,500 L0,500 Z" fill="#e37e5f" fillOpacity="0.05" />
                
                {/* Decorative Elements */}
                <circle cx="400" cy="150" r="60" fill="#e37e5f" fillOpacity="0.03" />
                <circle cx="380" cy="180" r="40" fill="#e37e5f" fillOpacity="0.05" />
              </svg>
            </div>

            {/* Floating Information Cards */}
            <div className="relative z-10 w-full max-w-md space-y-6">
               <div className="glass-card organic-round p-6 shadow-xl animate-float translate-x-12">
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center">
                        <Compass className="w-6 h-6 text-[#e37e5f]" />
                     </div>
                     <div>
                        <p className="text-[10px] font-extrabold text-[#e37e5f] uppercase tracking-widest">Active Trek</p>
                        <p className="text-sm font-bold text-slate-800">Sylhet Highland Loop</p>
                     </div>
                  </div>
               </div>

               <div className="glass-card organic-round p-6 shadow-xl animate-float -translate-x-8" style={{animationDelay: '1.5s'}}>
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                        <MapIcon className="w-6 h-6 text-blue-500" />
                     </div>
                     <div>
                        <p className="text-[10px] font-extrabold text-blue-400 uppercase tracking-widest">Popular Region</p>
                        <p className="text-sm font-bold text-slate-800">Sajek Valley Tracks</p>
                     </div>
                  </div>
               </div>

               <div className="glass-card organic-round p-6 shadow-xl animate-float translate-x-6" style={{animationDelay: '3s'}}>
                  <div className="flex items-center gap-4">
                     <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center">
                        <Plane className="w-6 h-6 text-purple-500" />
                     </div>
                     <div>
                        <p className="text-[10px] font-extrabold text-purple-400 uppercase tracking-widest">Travel Pulse</p>
                        <p className="text-sm font-bold text-slate-800">High Engagement</p>
                     </div>
                  </div>
               </div>
            </div>

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-orange-200 rounded-full blur-[100px] opacity-20"></div>
          </div>
        </div>

        {/* Categories Section - No Images */}
        <div className="mt-32 pt-20 border-t border-slate-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { label: "Coastal", icon: "🌊", count: "12 Routes", color: "bg-blue-50" },
              { label: "Highlands", icon: "⛰️", count: "8 Routes", color: "bg-orange-50" },
              { label: "Cultural", icon: "🏛️", count: "24 Routes", color: "bg-purple-50" },
              { label: "Tea Trails", icon: "🍃", count: "15 Routes", color: "bg-green-50" }
            ].map((cat, i) => (
              <div key={i} className="group cursor-pointer p-8 rounded-[2.5rem] border border-transparent hover:border-slate-100 hover:bg-white hover:shadow-xl transition-all">
                <div className={`w-16 h-16 ${cat.color} rounded-2xl flex items-center justify-center text-3xl mb-6 group-hover:scale-110 transition-transform`}>
                  {cat.icon}
                </div>
                <h4 className="text-xl font-serif font-bold text-slate-900 mb-1">{cat.label}</h4>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{cat.count}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Hero;
