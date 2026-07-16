'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../utils/api';
import { Charity } from '../types';

export function useCharity() {
  const queryClient = useQueryClient();

  const charityQuery = useQuery({
    queryKey: ['charityDetails'],
    queryFn: async () => {
      const response = await api.get('/charity');
      return response.data as Charity;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ details, qrFile }: { details: Charity; qrFile?: File }) => {
      const formData = new FormData();
      formData.append('upiId', details.upiId);
      formData.append('accountName', details.accountName);
      formData.append('bankName', details.bankName);
      formData.append('ifsc', details.ifsc);
      
      if (qrFile) {
        formData.append('qrImage', qrFile);
      } else if (details.qrImage) {
        formData.append('qrImage', details.qrImage);
      }

      const response = await api.post('/charity', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['charityDetails'] });
    },
  });

  return {
    charityDetails: charityQuery.data,
    isLoading: charityQuery.isLoading,
    error: charityQuery.error,
    
    updateCharity: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  };
}
