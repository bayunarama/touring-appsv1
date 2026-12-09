import apiClient from '@/services/api-client';
import type { BaseResponse } from '@/types/api';

export interface HealthInfo {
  app: string;
  env: string;
  supabase_configured: boolean;
}

export async function getHealth() {
  const { data } = await apiClient.get<BaseResponse<HealthInfo>>('/health/get-one');
  return data.data;
}
