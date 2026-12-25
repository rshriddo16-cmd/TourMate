import React from 'react';
import Logo from './Logo';
import { ViewState } from '../types';

interface HeaderProps {
  view: ViewState;
  savedCount: number;
  onNavigate: (view: ViewState) => void;
  /** Left out when AI already works without a key. */
  onConnect?: () => void;
  connected: boolean;
}

const Header: React.FC<HeaderProps> = ({ view, savedCount, onNavigate, onConnect, connected }) => (
  <header className={`header header-${view}`}>
    <div className="wrap header-inner">
      <button type="button" className="logo-button" onClick={() => onNavigate('landing')} aria-label="Tourmate home"><Logo /></button>
      <nav className="nav" aria-label="Main">
        {onConnect && <button type="button" className="nav-link nav-ai" onClick={onConnect}>{connected ? 'AI connected' : 'Connect AI'}</button>}
        <button type="button" className="nav-link" aria-current={view === 'landing' ? 'page' : undefined} onClick={() => onNavigate('landing')}>Plan<span className="nav-more"> a trip</span></button>
        <button type="button" className="nav-link" aria-current={view === 'trips' ? 'page' : undefined} onClick={() => onNavigate('trips')}>
          My trips{savedCount > 0 && <b>{savedCount}</b>}
        </button>
      </nav>
    </div>
  </header>
);

export default Header;
