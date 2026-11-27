
import React, { useState, useMemo } from 'react';
import { MapPin, Clock, CreditCard, Hotel, Utensils, Lightbulb, Settings2, X, Loader2, Sparkles, Star, CheckCircle2, ShoppingCart, Activity, ArrowRight, Train, Car, Tent, Mountain, ChevronRight, Navigation } from 'lucide-react';
import { TripItinerary, HotelRecommendation, RestaurantRecommendation } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { updateTripPlan } from '../services/geminiService';

interface ItineraryDisplayProps {
  itinerary: TripItinerary;
  onUpdate: (newItinerary: TripItinerary) => void;
}

const COLORS = ['#e37e5f', '#ff9a7b', '#2d3436', '#8e8e8e'];

type TabView = 'route' | 'stays' | 'dining';

const ItineraryDisplay: React.FC<ItineraryDisplayProps> = ({ itinerary, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<TabView>('route');
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const [selectedHotel, setSelectedHotel] = useState<HotelRecommendation | null>(null);
  const [selectedRestaurants, setSelectedRestaurants] = useState<RestaurantRecommendation[]>([]);

  const activityTotal = useMemo(() => 
    itinerary.itinerary.reduce((acc, day) => 
      acc + day.activities.reduce((s, a) => s + a.estimatedCost, 0), 0
    ), [itinerary]);

  const hotelTotal = useMemo(() => 
    selectedHotel ? selectedHotel.pricePerNight * (itinerary.numberOfNights || 1) : 0
  , [selectedHotel, itinerary.numberOfNights]);

  const diningTotal = useMemo(() => 
    selectedRestaurants.reduce((acc, r) => acc + r.averagePricePerPerson, 0)
  , [selectedRestaurants]);

  const finalTotal = useMemo(() => {
    return activityTotal + hotelTotal + diningTotal;
  }, [activityTotal, hotelTotal, diningTotal]);

  const budgetData = [
    { name: 'Activities', value: activityTotal },
    { name: 'Stay', value: hotelTotal },
    { name: 'Dining', value: diningTotal },
    { name: 'Reserve', value: finalTotal * 0.05 },
  ];

  const handleCustomization = async (request: string) => {
    if (!request.trim()) return;
    setIsUpdating(true);
    try {
      const updated = await updateTripPlan(itinerary, request);
      onUpdate(updated);
      setIsCustomizing(false);
    } catch (error) {
      alert("Failed to update itinerary.");
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleRestaurant = (res: RestaurantRecommendation) => {
    setSelectedRestaurants(prev => 
      prev.find(r => r.name === res.name) 
        ? prev.filter(r => r.name !== res.name)
        : [...prev, res]
    );
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'food': return <Utensils className="w-5 h-5" />;
      case 'transport': return <Train className="w-5 h-5" />;
      case 'sightseeing': return <Mountain className="w-5 h-5" />;
      case 'rest': return <Tent className="w-5 h-5" />;
      default: return <Activity className="w-5 h-5" />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 relative pb-40">
      {/* Abstract Header Visual */}
      <div className="relative w-full h-[300px] mb-8 organic-round overflow-hidden bg-slate-900 shadow-2xl p-12 flex items-center">
        <div className="absolute inset-0 opacity-10" style={{backgroundImage: 'radial-gradient(#e37e5f 2px, transparent 0)', backgroundSize: '30px 30px'}}></div>
        <div className="relative z-10 text-white max-w-2xl">
          <div className="inline-block px-3 py-1 rounded-full bg-orange-500/20 text-orange-400 text-[10px] font-extrabold mb-6 tracking-[0.3em] uppercase border border-orange-500/30">
             Active Masterplan
          </div>
          <h1 className="text-5xl md:text-6xl font-serif font-bold tracking-tight mb-6">
            {itinerary.destination}
          </h1>
          <div className="flex flex-wrap gap-6">
             <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
               <Clock className="w-4 h-4 text-orange-400" /> {itinerary.duration}
             </div>
             <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
               <Navigation className="w-4 h-4 text-orange-400" /> {itinerary.itinerary.length} Day Sequence
             </div>
          </div>
        </div>
        <div className="absolute right-[-100px] top-[-100px] w-96 h-96 bg-orange-500 rounded-full blur-[180px] opacity-20"></div>
      </div>

      {/* Primary Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-100 organic-round shadow-sm mb-12 max-w-fit mx-auto sticky top-24 z-40 backdrop-blur-md">
        <button 
          onClick={() => setActiveTab('route')}
          className={`px-8 py-3 organic-round text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'route' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-900'}`}
        >
          <Activity className="w-4 h-4" /> Route Blueprint
        </button>
        <button 
          onClick={() => setActiveTab('stays')}
          className={`px-8 py-3 organic-round text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'stays' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-900'}`}
        >
          <Hotel className="w-4 h-4" /> Accommodations
        </button>
        <button 
          onClick={() => setActiveTab('dining')}
          className={`px-8 py-3 organic-round text-sm font-bold flex items-center gap-2 transition-all ${activeTab === 'dining' ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-900'}`}
        >
          <Utensils className="w-4 h-4" /> Curated Dining
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-8">
          {activeTab === 'route' && (
            <div className="space-y-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {itinerary.itinerary.map((dayPlan) => (
                <div key={dayPlan.day} className="relative">
                  <div className="flex items-center gap-8 mb-12">
                    <div className="w-16 h-16 organic-round bg-slate-900 text-orange-400 flex items-center justify-center font-serif font-bold text-3xl shadow-2xl">
                      {dayPlan.day}
                    </div>
                    <div>
                       <h3 className="text-4xl font-serif font-bold text-slate-900">Stage {dayPlan.day}</h3>
                       <div className="flex items-center gap-2 mt-1">
                          <div className="w-8 h-1 bg-orange-100"></div>
                          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Execution Phase</span>
                       </div>
                    </div>
                  </div>
                  
                  <div className="space-y-10 ml-8 border-l-2 border-slate-100 pl-12">
                    {dayPlan.activities.map((activity, aIdx) => (
                      <div key={aIdx} className="bg-white organic-round p-10 shadow-sm border border-slate-50 hover-lift group">
                        <div className="flex flex-col md:flex-row justify-between items-start gap-10">
                          <div className="flex-1">
                            <div className="flex items-center gap-4 text-[10px] font-extrabold text-slate-400 mb-6 uppercase tracking-widest">
                              <span className="text-[#e37e5f] bg-orange-50 px-3 py-1 organic-round">{activity.time}</span>
                              <span>{activity.category}</span>
                            </div>
                            <h4 className="text-3xl font-serif font-bold text-slate-900 mb-4">{activity.title}</h4>
                            <p className="text-slate-500 text-lg leading-relaxed mb-10 font-medium italic">{activity.description}</p>
                            
                            <div className="flex flex-wrap items-center gap-8">
                               <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                  <MapPin className="w-4 h-4 text-[#e37e5f]" /> {activity.location}
                               </div>
                               <div className="px-5 py-2.5 bg-slate-50 organic-round text-xs font-extrabold text-slate-800">
                                  {activity.estimatedCost.toLocaleString()} BDT
                               </div>
                            </div>
                          </div>
                          <div className="w-20 h-20 bg-slate-900 text-white organic-round flex items-center justify-center shrink-0 group-hover:scale-110 transition duration-500">
                             {getCategoryIcon(activity.category)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'stays' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h3 className="text-4xl font-serif font-bold mb-10">Recommended Accommodations</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {itinerary.recommendations.hotels.map((hotel, i) => (
                  <div 
                    key={i} 
                    onClick={() => setSelectedHotel(hotel)}
                    className={`p-8 organic-round border-2 cursor-pointer transition-all ${selectedHotel?.name === hotel.name ? 'border-[#e37e5f] bg-orange-50/30' : 'border-slate-100 bg-white hover:border-orange-200'}`}
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-16 h-16 bg-slate-900 organic-round flex items-center justify-center">
                        <Hotel className="w-8 h-8 text-orange-400" />
                      </div>
                      <div className="flex items-center gap-1 bg-white px-3 py-1.5 organic-round shadow-sm border border-slate-50">
                        <Star className="w-4 h-4 text-orange-400 fill-orange-400" />
                        <span className="text-xs font-bold">{hotel.rating}</span>
                      </div>
                    </div>
                    <h4 className="text-2xl font-serif font-bold mb-2">{hotel.name}</h4>
                    <div className="flex items-end justify-between mt-8">
                      <div>
                        <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Per Night</div>
                        <div className="text-2xl font-bold text-slate-900">{hotel.pricePerNight.toLocaleString()} BDT</div>
                      </div>
                      {selectedHotel?.name === hotel.name ? (
                        <div className="w-10 h-10 bg-[#e37e5f] text-white rounded-full flex items-center justify-center shadow-lg"><CheckCircle2 /></div>
                      ) : (
                        <div className="text-xs font-bold text-[#e37e5f] uppercase tracking-widest">Select Stay</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'dining' && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <h3 className="text-4xl font-serif font-bold mb-10">Curated Dining Spots</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {itinerary.recommendations.restaurants.map((res, i) => {
                  const isSelected = selectedRestaurants.find(r => r.name === res.name);
                  return (
                    <div 
                      key={i} 
                      onClick={() => toggleRestaurant(res)}
                      className={`p-8 organic-round border-2 cursor-pointer transition-all ${isSelected ? 'border-teal-500 bg-teal-50/30' : 'border-slate-100 bg-white hover:border-teal-200'}`}
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div className={`w-16 h-16 organic-round flex items-center justify-center ${isSelected ? 'bg-teal-500' : 'bg-slate-900'}`}>
                          <Utensils className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Experience</div>
                      </div>
                      <h4 className="text-2xl font-serif font-bold mb-2">{res.name}</h4>
                      <div className="flex items-end justify-between mt-8">
                        <div>
                          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Avg Price / Person</div>
                          <div className="text-2xl font-bold text-slate-900">{res.averagePricePerPerson.toLocaleString()} BDT</div>
                        </div>
                        {isSelected && <div className="w-10 h-10 bg-teal-500 text-white rounded-full flex items-center justify-center shadow-lg"><CheckCircle2 /></div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar - FIXED STICKY POSITIONING */}
        <div className="lg:col-span-4 space-y-10 sticky top-32 h-fit">
          <div className="bg-slate-900 rounded-[3rem] p-12 text-white shadow-2xl border border-slate-800 relative overflow-hidden">
            <h3 className="text-xl font-serif font-bold mb-10 flex items-center gap-3">
              <Activity className="w-5 h-5 text-orange-400" /> Fiscal Analysis
            </h3>
            <div className="h-48 mb-10">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={budgetData} cx="50%" cy="50%" innerRadius={60} outerRadius={85} paddingAngle={10} dataKey="value">
                    {budgetData.map((_, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', color: '#000' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-6 pt-10 border-t border-slate-800">
               <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                  <span>ACTIVITIES</span>
                  <span className="text-white">{activityTotal.toLocaleString()} BDT</span>
               </div>
               <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                  <span>ACCOMMODATION</span>
                  <span className="text-white">{hotelTotal.toLocaleString()} BDT</span>
               </div>
               <div className="flex justify-between items-center text-xs font-bold text-slate-500">
                  <span>DINING</span>
                  <span className="text-white">{diningTotal.toLocaleString()} BDT</span>
               </div>
               <div className="flex justify-between items-end pt-4 border-t border-slate-800">
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-orange-400 mb-2">Total Budget</div>
                  <div className="flex items-end gap-2">
                     <span className="text-5xl font-serif font-bold text-white">{finalTotal.toLocaleString()}</span>
                     <span className="text-orange-400 text-xs font-bold mb-2">BDT</span>
                  </div>
               </div>
            </div>
          </div>

          <div className="bg-white rounded-[3rem] p-12 border border-slate-100 shadow-xl">
             <h3 className="text-2xl font-serif font-bold text-slate-900 mb-10">Intelligence Brief</h3>
             <div className="space-y-8">
                {itinerary.recommendations.travelTips.map((tip, i) => (
                  <div key={i} className="flex gap-5">
                     <div className="w-2 h-2 rounded-full bg-orange-400 mt-2 shrink-0"></div>
                     <p className="text-sm text-slate-500 leading-relaxed font-medium italic">{tip}</p>
                  </div>
                ))}
             </div>
          </div>
        </div>
      </div>

      {/* Floating Action - REFINED & GLASSY */}
      <div className="fixed bottom-8 left-6 right-6 md:left-1/2 md:-translate-x-1/2 md:max-w-lg z-50">
        <div className="bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-3 pl-8 organic-round shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex items-center justify-between gap-6 overflow-hidden">
          <div className="hidden sm:flex flex-col">
             <span className="text-[8px] text-orange-400 font-extrabold uppercase tracking-widest mb-0.5">Final Authorization</span>
             <span className="text-white text-xs font-bold opacity-80">{itinerary.destination} Trek</span>
          </div>
          <button className="px-8 py-3.5 bg-[#e37e5f] text-white organic-round font-extrabold text-xs hover:bg-[#d16d4f] transition-all flex items-center justify-center gap-2 group shadow-lg">
            <ShoppingCart className="w-4 h-4 group-hover:scale-110 transition" /> Confirm & Reserve
          </button>
        </div>
      </div>

      {isCustomizing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className="bg-white organic-round p-10 max-w-lg w-full shadow-2xl">
            <h3 className="text-3xl font-serif font-bold mb-6">Modify Logistics</h3>
            <textarea 
               autoFocus
               className="w-full h-40 p-6 bg-slate-50 border-2 border-slate-50 rounded-[2rem] outline-none focus:border-[#e37e5f] focus:bg-white mb-8 font-medium text-lg"
               placeholder="Specify updates (e.g., 'Shift to budget-friendly hostels')..."
            />
            <div className="flex justify-end gap-4">
               <button onClick={() => setIsCustomizing(false)} className="px-8 py-3 font-bold text-slate-400 hover:text-slate-600">Abort</button>
               <button 
                onClick={() => handleCustomization((document.querySelector('textarea') as HTMLTextAreaElement).value)} 
                className="px-10 py-3 bg-slate-900 text-white organic-round font-bold flex items-center gap-3"
               >
                 {isUpdating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5 text-orange-400" />}
                 Update System
               </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ItineraryDisplay;
