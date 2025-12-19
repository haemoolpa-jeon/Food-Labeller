import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import axios from '../lib/axios';

interface User {
  id: string;
  email: string;
  companyName?: string;
}

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, companyName?: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load token from localStorage on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('accessToken');
    const storedUser = localStorage.getItem('user');

    if (storedToken && storedUser) {
      setAccessToken(storedToken);
      setUser(JSON.parse(storedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post('/auth/login', { email, password });
      
      // Handle both response formats: direct tokens or nested in tokens object
      const accessToken = response.data.accessToken || response.data.tokens?.accessToken;
      const refreshToken = response.data.refreshToken || response.data.tokens?.refreshToken;
      const userData = response.data.user;
      
      if (!accessToken || !refreshToken) {
        throw new Error('Invalid response format: missing tokens');
      }
      
      // Store tokens
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      
      // Use user data from response or decode from token
      let user: User;
      if (userData) {
        user = {
          id: userData.id,
          email: userData.email,
          companyName: userData.companyName,
        };
      } else {
        // Fallback: decode from token
        const tokenPayload = JSON.parse(atob(accessToken.split('.')[1]));
        user = {
          id: tokenPayload.userId,
          email: tokenPayload.email,
        };
      }
      
      localStorage.setItem('user', JSON.stringify(user));
      setAccessToken(accessToken);
      setUser(user);
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  };

  const register = async (email: string, password: string, companyName?: string) => {
    try {
      await axios.post('/auth/register', { email, password, companyName });
      // After registration, automatically log in
      await login(email, password);
    } catch (error) {
      console.error('Registration failed:', error);
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setAccessToken(null);
    setUser(null);
  };

  const value: AuthContextType = {
    user,
    accessToken,
    login,
    register,
    logout,
    isAuthenticated: !!user && !!accessToken,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
