import { useQuery } from '@tanstack/react-query';

import { getHealth } from '@/services/health.service';

export function useBackendHealth() {
  return useQuery({ queryKey: ['system', 'health'], queryFn: getHealth, retry: 0 });
}
