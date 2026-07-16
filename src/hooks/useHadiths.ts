'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../utils/api';
import { Hadith } from '../types';

export function useHadiths() {
  const queryClient = useQueryClient();

  const activeQuery = useQuery({
    queryKey: ['activeHadith'],
    queryFn: async () => {
      const response = await api.get('/hadiths/active');
      return response.data as Hadith;
    },
  });

  const allQuery = useQuery({
    queryKey: ['allHadiths'],
    queryFn: async () => {
      const response = await api.get('/hadiths');
      return response.data as Hadith[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (hadith: Partial<Hadith>) => {
      const response = await api.post('/hadiths', hadith);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeHadith'] });
      queryClient.invalidateQueries({ queryKey: ['allHadiths'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Hadith> }) => {
      const response = await api.put(`/hadiths/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeHadith'] });
      queryClient.invalidateQueries({ queryKey: ['allHadiths'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/hadiths/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeHadith'] });
      queryClient.invalidateQueries({ queryKey: ['allHadiths'] });
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.post(`/hadiths/${id}/activate`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeHadith'] });
      queryClient.invalidateQueries({ queryKey: ['allHadiths'] });
    },
  });

  return {
    activeHadith: activeQuery.data,
    isActiveLoading: activeQuery.isLoading,
    activeError: activeQuery.error,

    allHadiths: allQuery.data,
    isAllLoading: allQuery.isLoading,
    allError: allQuery.error,

    createHadith: createMutation.mutateAsync,
    isCreating: createMutation.isPending,

    updateHadith: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,

    deleteHadith: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,

    activateHadith: activateMutation.mutateAsync,
    isActivating: activateMutation.isPending,
  };
}
