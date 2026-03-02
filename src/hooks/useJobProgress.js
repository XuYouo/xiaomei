import { useQuery } from '@tanstack/react-query';
import { getJobStatus } from '@/api/reports';

export function useJobProgress(jobId, enabled = true) {
  return useQuery({
    queryKey: ['job-progress', jobId],
    queryFn: () => getJobStatus(jobId),
    enabled: Boolean(jobId) && enabled,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'completed' || status === 'failed' ? false : 3000;
    },
  });
}
