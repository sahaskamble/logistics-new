'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const UserContext = createContext({
  user: null,
  isLoading: true,
  error: null,
  refetch: () => { },
});

export function UserProvider({ children, initialUser = null }) {
  const [user, setUser] = useState(initialUser);
  const [isLoading, setIsLoading] = useState(!initialUser);
  const [error, setError] = useState(null);

  const fetchUser = async () => {
    console.log("There is not initialUser")
    try {
      setIsLoading(true);
      setError(null);

      const response = await fetch('/api/getCurrentUser');
      const data = await response.json();

      if (data.success && data.output) {
        setUser(data.output);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
      setError(err.message);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch if we don't have initial user data
    if (!initialUser) {
      fetchUser();
    }
  }, [initialUser]);

  const value = {
    user,
    isLoading,
    error,
    refetch: fetchUser,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

// Custom hook to use the user context
export function useUser() {
  const context = useContext(UserContext);

  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }

  return context;
}

