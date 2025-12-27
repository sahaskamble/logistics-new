'use client';

import { useEffect, useRef, useState } from 'react';
import { pbClient } from '@/lib/pocketbase';
import { useUser } from '@/contexts/UserContext';

/**
 * Hook to get authenticated PocketBase client instance
 * Handles setting auth token from cookies/context
 */
export function usePocketBaseClient() {
  const { user } = useUser();
  const pbRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Initialize PocketBase client
    if (!pbRef.current) {
      pbRef.current = pbClient();
    }

    // Set auth token if user is available
    if (user) {
      // Get auth token from cookie
      const getAuthFromCookie = () => {
        try {
          const cookies = document.cookie("pb_auth");
          console.log("cookies", cookies);
          // const authCookie = cookies.find(c => c.trim().startsWith('pb_auth='));

          // if (authCookie) {
          //   const authValue = decodeURIComponent(authCookie.split('=')[1]);
          //   const authData = JSON.parse(authValue);
          //
          //   if (authData.token && authData.record) {
          //     pbRef.current.authStore.save(authData.token, authData.record);
          //     setIsReady(true);
          //     return true;
          //   }
          // }
        } catch (error) {
          console.error('Error parsing auth cookie:', error);
        }
        setIsReady(false);
        return false;
      };

      getAuthFromCookie();
    } else {
      // Clear auth if no user
      if (pbRef.current) {
        pbRef.current.authStore.clear();
      }
      setIsReady(false);
    }
  }, [user]);

  // Return null if not ready (to prevent subscription errors)
  // But still return the instance for non-realtime operations
  return pbRef.current;
}

