
import React, { useState } from 'react';
import { Send, Loader2, Info, Sparkles } from 'lucide-react';
import { generateTripPlan } from '../services/geminiService';
import { TripItinerary } from '../types';

interface PlanningInterfaceProps {
  onPlanGenerated: (itinerary: TripItinerary) => void;
}

const PlanningInterface: React.FC<PlanningInterfaceProps> = ({ onPlanGenerated }) => {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsLoading(true);
    try {
      const result = await generateTripPlan(prompt);
      onPlanGenerated(result);
    } catch (error) {
      console.error("Failed to generate plan:", error);
      alert("Something went wrong while planning your trip. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const suggestions = [
    "3-day Cox's Bazar trip with family under 30,000 BDT",
    "Weekend getaway to Sylhet tea gardens with friends",
    "A food tour in Old Dhaka for 2 people",
    "Adventure trip to Bandarban for 4 people"
  ];

  return (
    <div className="max-w-4xl mx-auto py-16 px-4">
      <div className="text-center mb-16">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-[#e37e5f] text-[10px] font-extrabold mb-4 tracking-[0.2em] uppercase">
          AI Planning
        </div>
        <h2 className="text-5xl font-serif font-bold text-slate-900 mb-6">Create Your Story</h2>
        <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">
          Tell Tourmate AI about your travel dreams. We'll craft a personalized itinerary that captures the soul of your destination.
        </p>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-orange-100/50 p-8 md:p-12 border border-orange-50">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={isLoading}
            className="w-full min-h-[220px] p-6 text-xl font-medium border-2 border-slate-50 rounded-[2rem] focus:ring-4 focus:ring-orange-50 focus:border-[#e37e5f] resize-none bg-slate-50/30 transition-all placeholder:text-slate-300"
            placeholder="E.g., I want a soulful 3-day trip to Sylhet for a group of 4. We want to stay in an eco-resort and visit the most photogenic tea gardens..."
          />
          <button
            type="submit"
            disabled={isLoading || !prompt.trim()}
            className="absolute bottom-6 right-6 bg-[#e37e5f] text-white p-5 rounded-full hover:bg-[#d16d4f] transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-orange-200 group"
          >
            {isLoading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Send className="w-8 h-8 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />}
          </button>
        </form>

        <div className="mt-12">
          <p className="text-xs font-extrabold text-slate-400 mb-6 flex items-center gap-2 uppercase tracking-widest">
            <Sparkles className="w-4 h-4 text-[#e37e5f]" />
            Inspiration Starters
          </p>
          <div className="flex flex-wrap gap-3">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => setPrompt(s)}
                className="text-sm bg-slate-50 hover:bg-orange-50 hover:text-[#e37e5f] text-slate-600 px-6 py-3 rounded-full transition-all border border-slate-100 font-bold"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlanningInterface;
