'use client';

import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../utils/api';
import { UserSession } from '../types';

export function useAuth() {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setToken(localStorage.getItem('token'));
      setEmail(localStorage.getItem('email'));
    }
  }, []);

  const loginMutation = useMutation({
    mutationFn: async (credentials: any) => {
      const response = await api.post('/auth/login', credentials);
      return response.data;
    },
    onSuccess: (data: UserSession) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('email', data.email);
      setToken(data.token);
      setEmail(data.email);
      queryClient.setQueryData(['adminUser'], { email: data.email });
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (credentials: any) => {
      const response = await api.post('/auth/register', credentials);
      return response.data;
    },
    onSuccess: (data: any) => {
      localStorage.setItem('token', data.token);
      localStorage.setItem('email', data.email);
      setToken(data.token);
      setEmail(data.email);
      queryClient.setQueryData(['adminUser'], { email: data.email });
    },
  });

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    setToken(null);
    setEmail(null);
    queryClient.setQueryData(['adminUser'], null);
  };

  const { data: user, isLoading } = useQuery({
    queryKey: ['adminUser'],
    queryFn: async () => {
      if (!token) return null;
      try {
        const response = await api.get('/auth/me');
        return response.data;
      } catch (err) {
        logout();
        return null;
      }
    },
    enabled: !!token,
  });

  return {
    user,
    token,
    email,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error,
    logout,
    isAuthenticated: !!token,
    isLoading,
  };
}
