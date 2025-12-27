'use client';

import { usePresence } from '@/lib/hooks/usePresence';

/**
 * Component to initialize presence system
 * This component should be added to the layout to track user online status
 */
export function PresenceInitializer() {
  usePresence(); // This hook handles all presence logic
  
  return null; // This component doesn't render anything
}

