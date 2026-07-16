'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../utils/api';
import { PrayerTiming } from '../types';

export function usePrayers(dateString?: string) {
  const queryClient = useQueryClient();

  const todayQuery = useQuery({
    queryKey: ['todayPrayerTiming', dateString],
    queryFn: async () => {
      const url = dateString ? `/prayers/today?date=${dateString}` : '/prayers/today';
      const response = await api.get(url);
      return response.data as PrayerTiming;
    },
    refetchInterval: 60 * 1000, // Refresh once per minute to sync clocks
  });

  const allQuery = useQuery({
    queryKey: ['allPrayerTimings'],
    queryFn: async () => {
      const response = await api.get('/prayers');
      return response.data as PrayerTiming[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (timing: Partial<PrayerTiming>) => {
      const response = await api.post('/prayers', timing);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todayPrayerTiming'] });
      queryClient.invalidateQueries({ queryKey: ['allPrayerTimings'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/prayers/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allPrayerTimings'] });
    },
  });

  const bulkUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post('/prayers/bulk', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todayPrayerTiming'] });
      queryClient.invalidateQueries({ queryKey: ['allPrayerTimings'] });
    },
  });

  return {
    todayTiming: todayQuery.data,
    isTodayLoading: todayQuery.isLoading,
    todayError: todayQuery.error,
    refetchToday: todayQuery.refetch,
    
    allTimings: allQuery.data,
    isAllLoading: allQuery.isLoading,
    allError: allQuery.error,

    upsertTiming: upsertMutation.mutateAsync,
    isUpserting: upsertMutation.isPending,

    deleteTiming: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,

    bulkUpload: bulkUploadMutation.mutateAsync,
    isUploading: bulkUploadMutation.isPending,
  };
}
