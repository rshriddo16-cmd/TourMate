import React from 'react';

const Logo: React.FC = () => (
  <span className="logo">
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="9" fill="#0F5E66" />
      <circle cx="24" cy="15" r="7" fill="#F7B733" />
      <path d="M5 19q15 19 30-2q-6 17-16 17T5 19Z" fill="#fff" />
    </svg>
    Tourmate
  </span>
);

export default Logo;
