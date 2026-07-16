'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../utils/api';
import { Announcement } from '../types';

export function useAnnouncements() {
  const queryClient = useQueryClient();

  const activeQuery = useQuery({
    queryKey: ['activeAnnouncements'],
    queryFn: async () => {
      const response = await api.get('/announcements/active');
      return response.data as Announcement[];
    },
  });

  const allQuery = useQuery({
    queryKey: ['allAnnouncements'],
    queryFn: async () => {
      const response = await api.get('/announcements');
      return response.data as Announcement[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (announcement: Partial<Announcement>) => {
      const response = await api.post('/announcements', announcement);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['allAnnouncements'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Announcement> }) => {
      const response = await api.put(`/announcements/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['allAnnouncements'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/announcements/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activeAnnouncements'] });
      queryClient.invalidateQueries({ queryKey: ['allAnnouncements'] });
    },
  });

  return {
    activeAnnouncements: activeQuery.data,
    isActiveLoading: activeQuery.isLoading,
    activeError: activeQuery.error,

    allAnnouncements: allQuery.data,
    isAllLoading: allQuery.isLoading,
    allError: allQuery.error,

    createAnnouncement: createMutation.mutateAsync,
    isCreating: createMutation.isPending,

    updateAnnouncement: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,

    deleteAnnouncement: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
