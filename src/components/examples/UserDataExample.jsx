'use client';

import { useUser } from "@/contexts/UserContext";

/**
 * Example component showing how to use user data in any Client Component
 * You can use this pattern in any component within the UserProvider
 */
export default function UserDataExample() {
  const { user, isLoading, error, refetch } = useUser();

  // Handle loading state
  if (isLoading) {
    return <div>Loading user data...</div>;
  }

  // Handle error state
  if (error) {
    return (
      <div>
        <p>Error: {error}</p>
        <button onClick={refetch}>Retry</button>
      </div>
    );
  }

  // Handle no user (guest)
  if (!user) {
    return <div>Please log in to view this content</div>;
  }

  // Render user data
  return (
    <div>
      <h2>User Information</h2>
      <p>Name: {user.name || user.username}</p>
      <p>Email: {user.email}</p>
      <p>ID: {user.id}</p>
      
      {/* Access any field from your PocketBase user record */}
      <p>First Name: {user.firstname}</p>
      <p>Last Name: {user.lastname}</p>
      
      <button onClick={refetch}>
        Refresh User Data
      </button>
    </div>
  );
}

