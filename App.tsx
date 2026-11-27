
import React, { useState, useCallback } from 'react';
import Header from './components/Header';
import Hero from './components/Hero';
import PlanningInterface from './components/PlanningInterface';
import ItineraryDisplay from './components/ItineraryDisplay';
import Dashboard from './components/Dashboard';
import { TripItinerary, ViewState } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('landing');
  const [currentItinerary, setCurrentItinerary] = useState<TripItinerary | null>(null);

  const handleStartPlanning = useCallback(() => {
    setCurrentView('planning');
  }, []);

  const handlePlanGenerated = useCallback((itinerary: TripItinerary) => {
    setCurrentItinerary(itinerary);
    setCurrentView('itinerary');
  }, []);

  const handleItineraryUpdate = useCallback((newItinerary: TripItinerary) => {
    setCurrentItinerary(newItinerary);
  }, []);

  const handleNavigate = useCallback((view: ViewState) => {
    setCurrentView(view);
  }, []);

  const renderView = () => {
    switch (currentView) {
      case 'landing':
        return <Hero onStartPlanning={handleStartPlanning} />;
      case 'planning':
        return <PlanningInterface onPlanGenerated={handlePlanGenerated} />;
      case 'itinerary':
        return currentItinerary ? (
          <ItineraryDisplay 
            itinerary={currentItinerary} 
            onUpdate={handleItineraryUpdate}
          />
        ) : <Hero onStartPlanning={handleStartPlanning} />;
      case 'dashboard':
        return <Dashboard />;
      default:
        return <Hero onStartPlanning={handleStartPlanning} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header onNavigate={handleNavigate} />
      
      <main className="flex-grow">
        {renderView()}
      </main>

      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
           <div className="flex items-center justify-center gap-2 mb-6">
              <div className="bg-teal-600 p-1 rounded">
                <img src="https://img.icons8.com/ios-filled/50/ffffff/compass.png" className="w-6 h-6" alt="Tourmate" />
              </div>
              <span className="text-xl font-bold">Tourmate</span>
           </div>
           <p className="text-gray-400 max-w-md mx-auto mb-8">
              Tourmate is your AI-powered travel companion that plans, books, and manages your entire trip — tailored for how Bangladesh actually travels.
           </p>
           <div className="flex justify-center gap-8 text-sm text-gray-500 border-t border-gray-800 pt-8">
              <a href="#" className="hover:text-teal-400 transition">About Us</a>
              <a href="#" className="hover:text-teal-400 transition">Privacy Policy</a>
              <a href="#" className="hover:text-teal-400 transition">Terms of Service</a>
              <a href="#" className="hover:text-teal-400 transition">Partner With Us</a>
           </div>
           <div className="mt-8 text-xs text-gray-600">
              © 2024 Tourmate Bangladesh. All rights reserved.
           </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
