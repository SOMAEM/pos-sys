// 1. Load React helpers and the API client
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/axios.js';

// 2. Create the context object
const AuthContext = createContext(null);

// 3. Provider component that wraps the whole app
export function AuthProvider({ children }) {
  // 1. State
  // 1.1 The current user, or null when signed out
  const [user, setUser] = useState(null);
  // 1.2 True while we check an existing token on page load
  const [loading, setLoading] = useState(true);

  // 2. On startup, restore the user from the saved token
  useEffect(() => {
    // 2.1 Keep track of whether this component is still on the page
    let active = true;

    // 2.2 Read the token saved by sign in
    const token = localStorage.getItem('token');

    // 2.3 No token means the user is signed out
    if (!token) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    // 2.4 Ask the backend who owns the token
    const loadUser = async () => {
      try {
        const res = await api.get('/auth/me');
        if (active) setUser(res.data.data.user);
      } catch {
        // 2.5 A bad or expired token is removed
        localStorage.removeItem('token');
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUser();

    // 2.6 Clean up when the provider is removed
    return () => {
      active = false;
    };
  }, []);

  // 3. Sign in and save the token
  const signin = async (email, password) => {
    // 3.1 Send the email and password to the backend
    const res = await api.post('/auth/signin', { email, password });

    // 3.2 Save the token so later requests can use it
    localStorage.setItem('token', res.data.data.token);

    // 3.3 Remember the user in React state
    setUser(res.data.data.user);
    return res.data.data.user;
  };

  const signinWithToken = async (token) => {
    localStorage.setItem('token', token);

    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      return res.data.data.user;
    } catch (error) {
      localStorage.removeItem('token');
      throw error;
    }
  };

  // 4. Sign up a new cashier and save the token
  const signup = async (username, email, password) => {
    // 4.1 Send the new account to the backend
    const res = await api.post('/auth/signup', { username, email, password });

    // 4.2 Save the token so later requests can use it
    localStorage.setItem('token', res.data.data.token);

    // 4.3 Remember the user in React state
    setUser(res.data.data.user);
    return res.data.data.user;
  };

  // 5. Sign out by deleting the token
  const signout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  // 6. Share the values with every child component
  return (
    <AuthContext.Provider value={{ user, loading, signin, signinWithToken, signup, signout }}>
      {children}
    </AuthContext.Provider>
  );
}

// 7. Small hook so pages can read the context easily
export function useAuth() {
  return useContext(AuthContext);
}