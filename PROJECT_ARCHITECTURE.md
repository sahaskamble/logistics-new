# Project Architecture & Implementation Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Directory Structure](#directory-structure)
4. [Core Architecture Patterns](#core-architecture-patterns)
5. [Authentication System](#authentication-system)
6. [Real-time Features](#real-time-features)
7. [Data Flow Patterns](#data-flow-patterns)
8. [Replication Guide for Other Frameworks](#replication-guide-for-other-frameworks)

---

## Project Overview

This is a Next.js-based logistics management system with real-time features (notifications, chat, presence) built on PocketBase as the backend. The architecture follows a clean separation of concerns with server-side actions, API routes, client-side hooks, and React Context for state management.

**Key Features:**
- User authentication with role-based access control (RBAC)
- Real-time notifications system
- Live chat with message management
- User presence tracking (online/offline status)
- Service provider management
- Order and container management
- CFS (Container Freight Station) operations

---

## Technology Stack

### Core Technologies
- **Next.js 16.0.9** - React framework with App Router
- **React 19.2.1** - UI library
- **PocketBase 0.26.5** - Backend-as-a-Service (BaaS)
- **Tailwind CSS 4** - Utility-first CSS framework
- **Shadcn UI** - Component library built on Radix UI

### Key Dependencies
- `pocketbase` - PocketBase JavaScript SDK
- `date-fns` - Date formatting utilities
- `sonner` - Toast notifications
- `lucide-react` - Icon library
- `recharts` - Chart library

---

## Directory Structure

```
linkmylogistics-new/
├── src/
│   ├── app/                          # Next.js App Router pages
│   │   ├── api/                      # API Routes (Next.js Route Handlers)
│   │   │   ├── chat/                 # Chat API endpoints
│   │   │   ├── notifications/        # Notification API endpoints
│   │   │   ├── presence/             # Presence API endpoints
│   │   │   ├── service-providers/    # Service provider endpoints
│   │   │   └── ...                   # Other API routes
│   │   ├── customer/                 # Customer-facing pages
│   │   │   ├── layout.jsx            # Customer layout with providers
│   │   │   ├── dashboard/            # Dashboard page
│   │   │   ├── chat/                 # Chat page
│   │   │   ├── cfs/                  # CFS operations pages
│   │   │   └── ...                   # Other customer pages
│   │   ├── home/                     # Public home page
│   │   ├── login/                    # Login page
│   │   └── layout.jsx                # Root layout
│   ├── components/                   # React components
│   │   ├── ui/                       # Shadcn UI components
│   │   ├── chat/                     # Chat-related components
│   │   ├── notifications/            # Notification components
│   │   ├── presence/                 # Presence components
│   │   └── ...                       # Other components
│   ├── contexts/                     # React Context providers
│   │   ├── UserContext.jsx           # User state management
│   │   ├── NotificationContext.jsx   # Notification state
│   │   └── ChatContext.jsx           # Chat state
│   ├── lib/                          # Core library code
│   │   ├── actions/                  # Server Actions (Next.js)
│   │   │   ├── notifications.js      # Notification server actions
│   │   │   ├── chat.js               # Chat server actions
│   │   │   ├── messages.js           # Message server actions
│   │   │   └── presence.js           # Presence server actions
│   │   ├── auth/                     # Authentication utilities
│   │   │   ├── get-Current-user.js   # Get current user (server-side)
│   │   │   ├── logout.js             # Logout logic
│   │   │   ├── rbac.js               # Role-based access control
│   │   │   └── refresh-auth.js       # Token refresh logic
│   │   ├── hooks/                    # Custom React hooks
│   │   │   ├── usePocketBaseClient.js # PocketBase client hook
│   │   │   ├── useNotifications.js   # Notifications hook
│   │   │   ├── useChat.js            # Chat hook
│   │   │   ├── useMessages.js        # Messages hook
│   │   │   └── usePresence.js        # Presence hook
│   │   ├── constants/                # Constants and configuration
│   │   ├── pocketbase.js             # PocketBase initialization
│   │   └── utils.js                  # Utility functions
│   └── hooks/                        # Additional hooks
├── public/                           # Static assets
├── package.json                      # Dependencies
└── next.config.mjs                   # Next.js configuration
```

---

## Core Architecture Patterns

### 1. **Server Actions Pattern** (`src/lib/actions/`)

Server Actions are Next.js functions that run on the server. They're marked with `'use server'` and can be called directly from client components.

**Purpose:** Handle server-side data operations with PocketBase, including authentication checks.

**Example Structure:**
```javascript
'use server';

import { getCurrentUser } from "../auth/get-Current-user";
import { pbServer } from "../pocketbase";

export async function getNotifications({ page = 1, perPage = 50 } = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  // Perform PocketBase operations
  const result = await pb.collection("notification").getList(page, perPage, {
    filter: `status = "Active" && createdFor = "${user.role}"`,
    sort: "-created",
  });

  return result;
}
```

**Key Points:**
- Always check authentication using `getCurrentUser()`
- Use `pbServer()` for server-side PocketBase instance
- Handle errors appropriately
- Return data in a consistent format

---

### 2. **API Routes Pattern** (`src/app/api/`)

API Routes are Next.js Route Handlers that handle HTTP requests. They act as a bridge between client-side code and server actions.

**Purpose:** Provide RESTful endpoints for client-side fetch requests.

**Example Structure:**
```javascript
import { getNotifications } from "@/lib/actions/notifications";
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    
    const result = await getNotifications({ page });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error.message,
    }, { status: 500 });
  }
}
```

**Key Points:**
- Extract query parameters from request URL
- Call server actions to perform operations
- Return JSON responses with proper status codes
- Handle errors gracefully

---

### 3. **Custom Hooks Pattern** (`src/lib/hooks/`)

Custom hooks encapsulate business logic and state management for specific features.

**Purpose:** Provide reusable logic for components, including real-time subscriptions.

**Example Structure:**
```javascript
'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePocketBaseClient } from './usePocketBaseClient';
import { useUser } from '@/contexts/UserContext';

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch initial data
  const fetchNotifications = useCallback(async () => {
    // ... fetch logic
  }, [user?.role]);

  // Set up real-time subscription
  useEffect(() => {
    if (!user?.id || !pb) return;

    fetchNotifications();

    let unsubscribe = null;
    try {
      unsubscribe = pb.collection('notification').subscribe('*', (e) => {
        // Handle real-time updates
      });
    } catch (error) {
      console.error('Error setting up subscription:', error);
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pb, user?.id, fetchNotifications]);

  return { notifications, unreadCount, loading, markAsRead, deleteNotification };
}
```

**Key Points:**
- Use `usePocketBaseClient()` to get authenticated PocketBase instance
- Use `useUser()` to access current user
- Set up real-time subscriptions in `useEffect`
- Always clean up subscriptions in the return function
- Handle loading and error states

---

### 4. **Context Provider Pattern** (`src/contexts/`)

Context providers wrap the application and provide global state to all components.

**Purpose:** Share state and functions across the entire application tree.

**Example Structure:**
```javascript
'use client';

import { createContext, useContext } from 'react';
import { useNotifications } from '@/lib/hooks/useNotifications';

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const notifications = useNotifications();

  return (
    <NotificationContext.Provider value={notifications}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  const context = useContext(NotificationContext);
  if (context === null) {
    throw new Error('useNotificationContext must be used within NotificationProvider');
  }
  return context;
}
```

**Key Points:**
- Wrap the hook logic in a Context Provider
- Export a custom hook for consuming the context
- Throw an error if used outside the provider
- Use in layout files to make available globally

---

### 5. **PocketBase Client Pattern** (`src/lib/pocketbase.js`)

Two PocketBase instances: one for server-side, one for client-side.

**Purpose:** Separate server and client PocketBase configurations.

**Structure:**
```javascript
import Pocketbase from 'pocketbase';
import { PB_URL } from './constants';

// Server-side instance (no auto-cancellation)
export function pbServer() {
  const pb = new Pocketbase(PB_URL);
  pb.autoCancellation(false);
  return pb;
}

// Client-side instance (with auto-cancellation)
export function pbClient() {
  const pb = new Pocketbase(PB_URL);
  pb.autoCancellation(true);
  return pb;
}
```

**Key Points:**
- Server instance: `autoCancellation(false)` for long-running operations
- Client instance: `autoCancellation(true)` for request cancellation
- Always use the appropriate instance for the context

---

## Authentication System

### Flow Overview

1. **Login** → User authenticates via `/api/login`
2. **Cookie Storage** → Auth token stored in `pb_auth` cookie
3. **Server-Side Auth** → `getCurrentUser()` reads cookie and validates token
4. **Client-Side Auth** → `usePocketBaseClient()` loads auth from cookie
5. **Token Refresh** → Automatic refresh on server-side operations

### Implementation Details

#### 1. Server-Side Authentication (`src/lib/auth/get-Current-user.js`)

```javascript
'use server';

import { cookies } from "next/headers";
import { pbServer } from "@/lib/pocketbase";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const pb = pbServer();

  // Get auth cookie
  const authCookie = cookieStore.get("pb_auth")?.value;
  if (!authCookie) return null;

  // Parse and set auth data
  const authData = JSON.parse(authCookie);
  pb.authStore.save(authData.token, authData.model);

  // Verify token validity
  if (pb.authStore.isValid) {
    try {
      await pb.collection("users").authRefresh();
    } catch (refreshErr) {
      // Token might still be valid
    }
    return pb.authStore.record || null;
  }

  return null;
}
```

**Key Points:**
- Reads `pb_auth` cookie
- Parses JSON auth data
- Manually sets PocketBase auth store
- Attempts token refresh
- Returns user record or null

#### 2. Client-Side Authentication (`src/lib/hooks/usePocketBaseClient.js`)

```javascript
'use client';

import { useEffect, useRef } from 'react';
import { pbClient } from '@/lib/pocketbase';
import { useUser } from '@/contexts/UserContext';

export function usePocketBaseClient() {
  const { user } = useUser();
  const pbRef = useRef(null);

  useEffect(() => {
    if (!pbRef.current) {
      pbRef.current = pbClient();
    }

    if (user) {
      // Load auth from cookie (implementation may vary)
      // Set pbRef.current.authStore with cookie data
    } else {
      pbRef.current.authStore.clear();
    }
  }, [user]);

  return pbRef.current;
}
```

**Key Points:**
- Creates singleton PocketBase client instance
- Loads auth from cookie when user is available
- Clears auth when user is null
- Returns client instance for subscriptions

#### 3. Role-Based Access Control (`src/lib/auth/rbac.js`)

```javascript
export const ROLE = {
  ROOT: "Root",
  MOD: "GOLMod",
  STAFF: "GOLStaff",
  MERCHANT: "Merchant",
  CUSTOMER: "Customer",
};

export function hasRole(user, roles = []) {
  if (!user) return false;
  return roles.includes(user.role);
}
```

**Usage:**
```javascript
import { hasRole, ROLE } from '@/lib/auth/rbac';

if (hasRole(user, [ROLE.ROOT, ROLE.MOD])) {
  // Allow access
}
```

---

## Real-time Features

### 1. Notifications System

#### Architecture Flow

```
PocketBase Collection: notification
    ↓
Server Actions (getNotifications, markAsRead, etc.)
    ↓
API Routes (/api/notifications)
    ↓
Custom Hook (useNotifications)
    ↓
Context Provider (NotificationContext)
    ↓
UI Components (NotificationBell, NotificationDropdown)
```

#### Implementation Steps

**Step 1: Server Actions** (`src/lib/actions/notifications.js`)
- `getNotifications()` - Fetch notifications with filters
- `getUnreadNotificationCount()` - Get unread count
- `markNotificationAsRead()` - Mark single notification as read
- `markAllNotificationsAsRead()` - Mark all as read
- `deleteNotification()` - Delete notification

**Step 2: API Routes** (`src/app/api/notifications/route.js`)
- `GET /api/notifications` - List notifications
- `POST /api/notifications` - Mark all as read
- `PATCH /api/notifications/[id]` - Mark one as read
- `DELETE /api/notifications/[id]` - Delete notification

**Step 3: Custom Hook** (`src/lib/hooks/useNotifications.js`)
```javascript
export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch initial data
  const fetchNotifications = useCallback(async () => {
    const response = await fetch('/api/notifications?page=1&perPage=50');
    const data = await response.json();
    if (data.items) {
      setNotifications(data.items);
    }
  }, [user?.role]);

  // Real-time subscription
  useEffect(() => {
    if (!user?.id || !pb) return;

    fetchNotifications();

    let unsubscribe = null;
    try {
      unsubscribe = pb.collection('notification').subscribe('*', (e) => {
        const record = e.record;

        // Filter by user role
        if (record.createdFor === user.role && record.status === 'Active') {
          if (e.action === 'create') {
            // Add new notification
            setNotifications(prev => {
              if (prev.find(n => n.id === record.id)) return prev;
              return [record, ...prev];
            });
            if (!record.isRead) {
              setUnreadCount(prev => prev + 1);
            }
          } else if (e.action === 'update') {
            // Update existing notification
            setNotifications(prev =>
              prev.map(n => n.id === record.id ? record : n)
            );
          } else if (e.action === 'delete') {
            // Remove deleted notification
            setNotifications(prev => prev.filter(n => n.id !== record.id));
          }
        }
      });
    } catch (error) {
      console.error('Error setting up subscription:', error);
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pb, user?.id, fetchNotifications]);

  return { notifications, unreadCount, loading, markAsRead, deleteNotification };
}
```

**Step 4: Context Provider** (`src/contexts/NotificationContext.jsx`)
- Wraps `useNotifications` hook
- Provides state to all components

**Step 5: UI Components**
- `NotificationBell` - Bell icon with unread count badge
- `NotificationDropdown` - Dropdown panel with notification list
- `NotificationItem` - Individual notification card

---

### 2. Chat System

#### Architecture Flow

```
PocketBase Collections: chat_session, messages
    ↓
Server Actions (getChatSessions, sendMessage, etc.)
    ↓
API Routes (/api/chat, /api/chat/[id]/messages)
    ↓
Custom Hooks (useChat, useMessages)
    ↓
Context Provider (ChatContext)
    ↓
UI Components (ChatList, ChatWindow, MessageInput)
```

#### Implementation Steps

**Step 1: Server Actions**
- `getChatSessions()` - Fetch user's chat sessions
- `createChatSession()` - Create new chat session
- `updateChatSession()` - Update session (status, etc.)
- `getMessages()` - Fetch messages in a session
- `sendMessage()` - Send a new message
- `markMessagesAsRead()` - Mark messages as read

**Step 2: Custom Hooks**

**useChat** (`src/lib/hooks/useChat.js`):
```javascript
export function useChat() {
  const [sessions, setSessions] = useState([]);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch sessions
  const fetchSessions = useCallback(async () => {
    const response = await fetch('/api/chat');
    const data = await response.json();
    if (data.items) {
      setSessions(data.items);
    }
  }, [user?.id]);

  // Real-time subscription
  useEffect(() => {
    if (!user?.id || !pb) return;

    fetchSessions();

    let unsubscribe = null;
    try {
      unsubscribe = pb.collection('chat_session').subscribe('*', (e) => {
        const record = e.record;

        // Check if session involves current user
        if (record.customer === user.id || 
            record.agent === user.id || 
            record.client === user.id) {
          if (e.action === 'create') {
            setSessions(prev => {
              if (prev.find(s => s.id === record.id)) return prev;
              return [record, ...prev];
            });
          } else if (e.action === 'update') {
            setSessions(prev =>
              prev.map(s => s.id === record.id ? record : s)
            );
          } else if (e.action === 'delete') {
            setSessions(prev => prev.filter(s => s.id !== record.id));
          }
        }
      });
    } catch (error) {
      console.error('Error subscribing to chat sessions:', error);
      unsubscribe = null;
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pb, user?.id, fetchSessions]);

  return { sessions, loading, createSession, updateSession };
}
```

**useMessages** (`src/lib/hooks/useMessages.js`):
```javascript
export function useMessages(chatId) {
  const [messages, setMessages] = useState([]);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!chatId) return;
    const response = await fetch(`/api/chat/${chatId}/messages`);
    const data = await response.json();
    if (data.items) {
      setMessages(data.items);
    }
  }, [chatId]);

  // Real-time subscription
  useEffect(() => {
    if (!chatId || !pb) return;

    fetchMessages();

    let unsubscribe = null;
    try {
      unsubscribe = pb.collection('messages').subscribe('*', (e) => {
        const record = e.record;

        // Only process messages for current chat
        if (record.chatSession === chatId) {
          if (e.action === 'create') {
            setMessages(prev => {
              if (prev.find(m => m.id === record.id)) return prev;
              return [...prev, record];
            });
          } else if (e.action === 'update') {
            setMessages(prev =>
              prev.map(m => m.id === record.id ? record : m)
            );
          } else if (e.action === 'delete') {
            setMessages(prev => prev.filter(m => m.id !== record.id));
          }
        }
      });
    } catch (error) {
      console.error('Error subscribing to messages:', error);
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [chatId, pb, fetchMessages]);

  return { messages, loading, sendMessage, markAsRead };
}
```

**Step 3: UI Components**
- `ChatList` - List of chat sessions
- `ChatWindow` - Active chat interface
- `MessageList` - List of messages
- `MessageInput` - Input for sending messages

---

### 3. Presence System

#### Architecture Flow

```
PocketBase Collection: presence
    ↓
Server Actions (setUserOnline, setUserOffline, updateLastSeen)
    ↓
API Routes (/api/presence)
    ↓
Custom Hook (usePresence, useUserPresence)
    ↓
Component (PresenceInitializer)
```

#### Implementation Steps

**Step 1: Server Actions** (`src/lib/actions/presence.js`)
- `setUserOnline()` - Set user status to online
- `setUserOffline()` - Set user status to offline
- `updateLastSeen()` - Update last seen timestamp
- `getPresence()` - Get presence for specific users

**Step 2: Custom Hooks**

**usePresence** - For current user:
```javascript
export function usePresence() {
  const [isOnline, setIsOnline] = useState(false);
  const pb = usePocketBaseClient();
  const { user } = useUser();

  // Initialize presence (set online)
  const initializePresence = useCallback(async () => {
    if (!user?.id) return;
    await fetch('/api/presence', {
      method: 'POST',
      body: JSON.stringify({ action: 'online' }),
    });
    setIsOnline(true);
  }, [user?.id]);

  // Send heartbeat
  const sendHeartbeat = useCallback(async () => {
    if (!user?.id || !isOnline) return;
    await fetch('/api/presence', {
      method: 'POST',
      body: JSON.stringify({ action: 'heartbeat' }),
    });
  }, [user?.id, isOnline]);

  // Set offline
  const setOffline = useCallback(async () => {
    if (!user?.id) return;
    await fetch('/api/presence', {
      method: 'POST',
      body: JSON.stringify({ action: 'offline' }),
    });
    // Also use sendBeacon for reliability
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/presence/offline', JSON.stringify({ userId: user.id }));
    }
    setIsOnline(false);
  }, [user?.id]);

  // Set up heartbeat interval
  useEffect(() => {
    if (!isOnline) return;

    const interval = setInterval(() => {
      sendHeartbeat();
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [isOnline, sendHeartbeat]);

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setOffline();
      } else {
        initializePresence();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [initializePresence, setOffline]);

  // Initialize on mount, cleanup on unmount
  useEffect(() => {
    initializePresence();
    return () => {
      setOffline();
    };
  }, [initializePresence, setOffline]);

  return { isOnline, presenceRecord };
}
```

**useUserPresence** - For other users:
```javascript
export function useUserPresence(userIds) {
  const [presenceMap, setPresenceMap] = useState({});
  const pb = usePocketBaseClient();

  useEffect(() => {
    if (!userIds || userIds.length === 0 || !pb) return;

    // Fetch initial presence
    const fetchPresence = async () => {
      try {
        const response = await fetch(`/api/presence?userIds=${userIds.join(',')}`);
        const data = await response.json();
        if (data.success) {
          const map = {};
          data.presence.forEach(p => {
            map[p.user] = p;
          });
          setPresenceMap(map);
        }
      } catch (error) {
        console.error('Error fetching presence:', error);
      }
    };

    fetchPresence();

    // Subscribe to real-time updates
    let unsubscribe = null;
    try {
      unsubscribe = pb.collection('presence').subscribe('*', (e) => {
        const record = e.record;
        if (userIds.includes(record.user)) {
          setPresenceMap(prev => ({
            ...prev,
            [record.user]: record,
          }));
        }
      });
    } catch (error) {
      console.error('Error subscribing to presence:', error);
    }

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [userIds, pb]);

  return presenceMap;
}
```

**Step 3: Component** (`src/components/presence/PresenceInitializer.jsx`)
```javascript
'use client';

import { usePresence } from '@/lib/hooks/usePresence';

export function PresenceInitializer() {
  usePresence(); // Initialize presence tracking
  return null; // No UI
}
```

**Key Points:**
- Initialize presence when user logs in
- Send heartbeat every 30 seconds
- Set offline when page becomes hidden
- Use `sendBeacon` for reliable offline detection
- Subscribe to presence updates for other users

---

## Data Flow Patterns

### 1. Server-Side Data Fetching

```
Server Component (page.jsx)
    ↓
getCurrentUser() - Get user from cookie
    ↓
Server Action - Fetch data from PocketBase
    ↓
Pass data as props to Client Components
```

**Example:**
```javascript
// app/customer/layout.jsx
export default async function RootCustomerLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <UserProvider initialUser={user}>
      {children}
    </UserProvider>
  );
}
```

### 2. Client-Side Data Fetching

```
Client Component
    ↓
Custom Hook (useNotifications, useChat, etc.)
    ↓
Fetch from API Route (/api/notifications)
    ↓
API Route calls Server Action
    ↓
Server Action queries PocketBase
    ↓
Data flows back through the chain
```

### 3. Real-time Updates Flow

```
PocketBase Collection Change
    ↓
PocketBase Real-time Subscription (in Custom Hook)
    ↓
useEffect callback receives event
    ↓
Update React state (setState)
    ↓
Component re-renders with new data
```

---

## Replication Guide for Other Frameworks

### For React Native (Expo)

#### 1. **Project Structure Adaptation**

```
expo-app/
├── src/
│   ├── screens/              # Equivalent to app/ pages
│   │   ├── customer/
│   │   ├── chat/
│   │   └── ...
│   ├── components/           # Same structure
│   ├── contexts/             # Same structure
│   ├── hooks/                # Same structure
│   ├── lib/
│   │   ├── actions/          # Convert to API service functions
│   │   ├── api/              # API service layer
│   │   ├── auth/             # Same structure
│   │   └── pocketbase.js     # Same structure
│   └── navigation/           # React Navigation setup
```

#### 2. **Replace Next.js Patterns**

**Server Actions → API Service Functions:**
```javascript
// lib/api/notifications.js
export async function getNotifications({ page = 1, perPage = 50 } = {}) {
  const response = await fetch(`${API_URL}/api/notifications?page=${page}&perPage=${perPage}`, {
    headers: {
      'Authorization': `Bearer ${authToken}`,
    },
  });
  return response.json();
}
```

**API Routes → Backend API or Direct PocketBase:**
- Option 1: Keep Next.js backend, call from mobile app
- Option 2: Call PocketBase directly from mobile (with proper auth)

**Cookie Storage → AsyncStorage/SecureStore:**
```javascript
// lib/auth/storage.js
import * as SecureStore from 'expo-secure-store';

export async function saveAuth(authData) {
  await SecureStore.setItemAsync('pb_auth', JSON.stringify(authData));
}

export async function getAuth() {
  const authData = await SecureStore.getItemAsync('pb_auth');
  return authData ? JSON.parse(authData) : null;
}
```

**Layout Files → Navigation:**
```javascript
// navigation/AppNavigator.js
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

const Stack = createStackNavigator();

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Customer" component={CustomerStack} />
        <Stack.Screen name="Chat" component={ChatScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
```

#### 3. **Real-time Subscriptions**

Same pattern works in React Native:
```javascript
// hooks/useNotifications.js
export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const pb = usePocketBaseClient();

  useEffect(() => {
    if (!pb) return;

    const unsubscribe = pb.collection('notification').subscribe('*', (e) => {
      // Handle updates
    });

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [pb]);

  return { notifications };
}
```

#### 4. **UI Components**

Replace Shadcn UI with React Native components:
- `Button` → `TouchableOpacity` or `Pressable`
- `Input` → `TextInput`
- `Card` → `View` with styling
- Use libraries like `react-native-paper` or `native-base` for UI components

---

### For Vue.js (Nuxt 3)

#### 1. **Project Structure Adaptation**

```
nuxt-app/
├── server/
│   ├── api/                  # API routes (Nuxt server routes)
│   │   ├── notifications.ts
│   │   └── chat.ts
│   └── utils/                 # Server utilities
│       └── pocketbase.ts
├── composables/              # Equivalent to hooks
│   ├── useNotifications.ts
│   ├── useChat.ts
│   └── usePocketBaseClient.ts
├── stores/                   # Pinia stores (equivalent to Context)
│   ├── user.ts
│   ├── notifications.ts
│   └── chat.ts
├── components/              # Same structure
└── pages/                   # Pages (file-based routing)
```

#### 2. **Replace Next.js Patterns**

**Server Actions → Server API Routes:**
```typescript
// server/api/notifications.get.ts
import { pbServer } from '~/server/utils/pocketbase';
import { getCurrentUser } from '~/server/utils/auth';

export default defineEventHandler(async (event) => {
  const user = await getCurrentUser(event);
  if (!user) {
    throw createError({ statusCode: 401, message: 'Unauthorized' });
  }

  const pb = pbServer();
  const query = getQuery(event);
  const result = await pb.collection('notification').getList(
    parseInt(query.page) || 1,
    parseInt(query.perPage) || 50,
    {
      filter: `status = "Active" && createdFor = "${user.role}"`,
    }
  );

  return result;
});
```

**Context Providers → Pinia Stores:**
```typescript
// stores/notifications.ts
import { defineStore } from 'pinia';
import { useNotifications } from '~/composables/useNotifications';

export const useNotificationStore = defineStore('notifications', () => {
  const { notifications, unreadCount, loading, markAsRead } = useNotifications();

  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
  };
});
```

**Custom Hooks → Composables:**
```typescript
// composables/useNotifications.ts
export function useNotifications() {
  const notifications = ref([]);
  const unreadCount = ref(0);
  const loading = ref(true);
  const pb = usePocketBaseClient();
  const userStore = useUserStore();

  const fetchNotifications = async () => {
    // Fetch logic
  };

  watchEffect(() => {
    if (!userStore.user?.id || !pb.value) return;

    fetchNotifications();

    const unsubscribe = pb.value.collection('notification').subscribe('*', (e) => {
      // Handle updates
    });

    onUnmounted(() => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
  });

  return {
    notifications: readonly(notifications),
    unreadCount: readonly(unreadCount),
    loading: readonly(loading),
    markAsRead,
  };
}
```

#### 3. **Authentication**

```typescript
// server/utils/auth.ts
import { readBody, getCookie } from 'h3';
import { pbServer } from './pocketbase';

export async function getCurrentUser(event) {
  const pb = pbServer();
  const authCookie = getCookie(event, 'pb_auth');

  if (!authCookie) return null;

  const authData = JSON.parse(authCookie);
  pb.authStore.save(authData.token, authData.model);

  if (pb.authStore.isValid) {
    return pb.authStore.record;
  }

  return null;
}
```

---

### For SvelteKit

#### 1. **Project Structure Adaptation**

```
sveltekit-app/
├── src/
│   ├── routes/
│   │   ├── api/              # API routes
│   │   │   ├── notifications/
│   │   │   └── chat/
│   │   └── customer/         # Pages
│   ├── lib/
│   │   ├── stores/           # Svelte stores
│   │   │   ├── user.ts
│   │   │   ├── notifications.ts
│   │   │   └── chat.ts
│   │   ├── actions/          # Server actions (SvelteKit)
│   │   ├── hooks/            # Reusable functions
│   │   └── pocketbase.ts
│   └── components/
```

#### 2. **Replace Next.js Patterns**

**Server Actions → SvelteKit Server Actions:**
```typescript
// src/lib/actions/notifications.ts
import { pbServer } from '$lib/pocketbase';
import { getCurrentUser } from '$lib/auth';

export async function getNotifications({ page = 1, perPage = 50 } = {}) {
  const pb = pbServer();
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('Unauthorized');
  }

  const result = await pb.collection('notification').getList(page, perPage, {
    filter: `status = "Active" && createdFor = "${user.role}"`,
  });

  return result;
}
```

**Context Providers → Svelte Stores:**
```typescript
// src/lib/stores/notifications.ts
import { writable, derived } from 'svelte/store';
import { useNotifications } from '$lib/hooks/useNotifications';

function createNotificationStore() {
  const { subscribe, set, update } = writable({
    notifications: [],
    unreadCount: 0,
    loading: true,
  });

  const { notifications, unreadCount, loading, markAsRead } = useNotifications();

  // Sync with hook
  notifications.subscribe(n => {
    update(state => ({ ...state, notifications: n }));
  });

  return {
    subscribe,
    markAsRead,
  };
}

export const notifications = createNotificationStore();
```

**Custom Hooks → Svelte Functions:**
```typescript
// src/lib/hooks/useNotifications.ts
import { writable } from 'svelte/store';
import { usePocketBaseClient } from './usePocketBaseClient';
import { user } from '$lib/stores/user';

export function useNotifications() {
  const notifications = writable([]);
  const unreadCount = writable(0);
  const loading = writable(true);
  const pb = usePocketBaseClient();

  const fetchNotifications = async () => {
    // Fetch logic
  };

  // Set up real-time subscription
  user.subscribe(currentUser => {
    if (!currentUser?.id || !pb) return;

    fetchNotifications();

    const unsubscribe = pb.collection('notification').subscribe('*', (e) => {
      // Handle updates
      notifications.update(n => {
        // Update logic
        return n;
      });
    });

    return () => {
      if (unsubscribe && typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  });

  return {
    notifications: { subscribe: notifications.subscribe },
    unreadCount: { subscribe: unreadCount.subscribe },
    loading: { subscribe: loading.subscribe },
    markAsRead,
  };
}
```

---

## Key Implementation Principles

### 1. **Separation of Concerns**
- **Server Actions**: Pure data operations, no UI logic
- **API Routes**: HTTP request handling, validation
- **Custom Hooks**: Business logic, state management
- **Context Providers**: Global state sharing
- **Components**: UI rendering only

### 2. **Error Handling**
- Always wrap async operations in try-catch
- Provide meaningful error messages
- Handle loading states properly
- Gracefully handle missing data

### 3. **Real-time Subscriptions**
- Always check if PocketBase client is available
- Verify user authentication before subscribing
- Clean up subscriptions in useEffect return function
- Handle subscription errors gracefully
- Check if unsubscribe is a function before calling

### 4. **Authentication Flow**
- Server-side: Read from cookies, validate token
- Client-side: Load from storage, set in PocketBase client
- Always check user existence before operations
- Handle token refresh automatically

### 5. **State Management**
- Use Context for global state (user, notifications, chat)
- Use local state for component-specific data
- Keep state updates in hooks, not components
- Minimize prop drilling with Context

### 6. **Performance Optimization**
- Use `useCallback` for functions passed to dependencies
- Use `useMemo` for expensive computations
- Debounce real-time updates if needed
- Clean up subscriptions and intervals

---

## Common Patterns Summary

### Pattern 1: Server Action → API Route → Hook → Context → Component

```
Server Action (lib/actions/)
    ↓
API Route (app/api/)
    ↓
Custom Hook (lib/hooks/)
    ↓
Context Provider (contexts/)
    ↓
Component (components/)
```

### Pattern 2: Real-time Subscription

```javascript
useEffect(() => {
  if (!user?.id || !pb) return;

  let unsubscribe = null;
  try {
    unsubscribe = pb.collection('collection').subscribe('*', (e) => {
      // Handle create, update, delete
    });
  } catch (error) {
    console.error('Subscription error:', error);
  }

  return () => {
    if (unsubscribe && typeof unsubscribe === 'function') {
      unsubscribe();
    }
  };
}, [pb, user?.id]);
```

### Pattern 3: Authentication Check

```javascript
// Server-side
const user = await getCurrentUser();
if (!user) {
  throw new Error("Unauthorized");
}

// Client-side
const { user } = useUser();
if (!user?.id) {
  return null; // or redirect
}
```

---

## Conclusion

This architecture provides a scalable, maintainable foundation for building real-time applications with PocketBase. The patterns can be adapted to any framework by:

1. **Replacing Next.js-specific features** (Server Actions, API Routes) with framework equivalents
2. **Maintaining the same logical structure** (Actions → Routes → Hooks → Context → Components)
3. **Keeping PocketBase integration patterns** (Real-time subscriptions, authentication)
4. **Adapting state management** (Context → Framework's state solution)

The key is understanding the **data flow** and **separation of concerns**, which remain consistent across frameworks.

