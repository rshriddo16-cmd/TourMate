
import React from 'react';
import { Calendar, MapPin, Users, Heart, Clock, Plus, Compass, Activity, Globe } from 'lucide-react';

const Dashboard: React.FC = () => {
  const savedTrips = [
    { id: 1, name: "Sunset at Cox's Bazar", date: "Dec 15 - Dec 18, 2024", members: 5, status: "Confirmed", color: "bg-blue-100" },
    { id: 2, name: "Tea Garden Trails: Sylhet", date: "Jan 05 - Jan 07, 2025", members: 8, status: "Draft", color: "bg-green-100" },
    { id: 3, name: "Dhaka Heritage Walk", date: "Feb 10, 2025", members: 2, status: "Exploring", color: "bg-purple-100" },
  ];

  return (
    <div className="max-w-7xl mx-auto py-20 px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8 mb-16">
        <div>
          <h1 className="text-5xl font-serif font-bold text-slate-900 mb-4 tracking-tight">Welcome back, Explorer</h1>
          <p className="text-slate-500 font-medium text-lg italic">Your next chapter awaits. You have {savedTrips.length} journeys in progress.</p>
        </div>
        <button className="flex items-center gap-2 px-8 py-4 bg-slate-900 text-white organic-round font-bold text-sm hover:bg-[#e37e5f] transition-all">
          <Plus className="w-5 h-5" /> Start New Trek
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
        {savedTrips.map((trip) => (
          <div key={trip.id} className="bg-white organic-round overflow-hidden shadow-sm border border-orange-50 hover-lift group">
            <div className={`relative h-64 overflow-hidden ${trip.color} flex items-center justify-center`}>
              {/* Abstract Visual Pattern Replacement for Images */}
              <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#000 1px, transparent 0)', backgroundSize: '20px 20px'}}></div>
              <svg viewBox="0 0 200 200" className="w-40 h-40 text-slate-900/10 animate-spin-slow">
                 <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="10 5" />
                 <path d="M100,20 L180,100 L100,180 L20,100 Z" fill="none" stroke="currentColor" strokeWidth="1" />
              </svg>
              <div className="absolute top-6 right-6">
                <span className={`px-4 py-2 organic-round text-[10px] font-extrabold uppercase tracking-widest shadow-lg ${
                  trip.status === 'Confirmed' ? 'bg-orange-500 text-white' : 
                  trip.status === 'Draft' ? 'bg-white text-slate-800' : 'bg-slate-900 text-white'
                }`}>
                  {trip.status}
                </span>
              </div>
            </div>
            <div className="p-8">
              <h3 className="text-2xl font-serif font-bold text-slate-900 mb-4">{trip.name}</h3>
              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
                  <Calendar className="w-4 h-4 text-[#e37e5f]" />
                  {trip.date}
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-slate-400">
                  <Users className="w-4 h-4 text-[#e37e5f]" />
                  {trip.members} Travelers
                </div>
              </div>
              <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                 <button className="text-[#e37e5f] font-extrabold text-xs uppercase tracking-widest hover:underline transition">View Trek</button>
                 <div className="flex -space-x-2">
                   {[1,2,3].map(i => (
                     <div key={i} className="w-10 h-10 organic-round border-2 border-white bg-orange-50 flex items-center justify-center text-[10px] font-extrabold text-[#e37e5f]">
                        U{i}
                     </div>
                   ))}
                 </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-24 bg-slate-900 organic-round p-12 md:p-16 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#e37e5f] rounded-full blur-[100px] opacity-20 translate-x-1/4 -translate-y-1/4"></div>
        <div className="relative z-10 max-w-xl">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.3em] mb-4 text-orange-400">Elite Membership</div>
          <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6 italic">Tourmate Premium</h2>
          <p className="text-slate-400 text-lg mb-10 leading-relaxed font-medium">
            Unlock professional routes, high-resolution offline maps, and personalized curation for your group. 
            Experience Bangladesh like never before for just 499 BDT.
          </p>
          <button className="px-10 py-5 bg-[#e37e5f] text-white organic-round font-extrabold text-sm hover:bg-[#d16d4f] transition-all shadow-xl shadow-orange-900/20">Upgrade my Story</button>
        </div>
        <div className="absolute right-[-40px] bottom-[-40px] opacity-5 transform -rotate-12">
          <Compass className="w-96 h-96" />
        </div>
      </div>
      <style>{`
        .animate-spin-slow {
          animation: spin 20s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default Dashboard;
