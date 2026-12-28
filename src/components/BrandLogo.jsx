import React from 'react';
import { assetUrl } from '../utils/assets.js';

// Shared original hand-drawn wordmark for both the header and loading screen.
export function BrandLogo({ className = '' }) {
  return (
    <img
      className={'brand-logo ' + className}
      src={assetUrl('art/brand/monster-jam.webp')}
      alt="Monster Jam"
      width="1200"
      height="256"
      draggable="false"
      fetchPriority="high"
    />
  );
}
