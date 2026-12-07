import { get, patch, post } from '../api/client';
import type {
  IntervalUnit,
  ResetPolicyResponse,
  ResetType,
  WeekStartDay,
} from '../api/types';

export interface ResetPolicyRequest {
  name: string;
  resetType: ResetType;
  resetTime: string;
  timezone: string;
  weekStartDay?: WeekStartDay;
  active: boolean;
  interval?: number;
  intervalUnit?: IntervalUnit;
}

export type ResetPolicyPatchRequest = Partial<ResetPolicyRequest>;

export const resetPoliciesQueryKey = ['reset-policies'] as const;

export function fetchResetPolicies(signal?: AbortSignal): Promise<ResetPolicyResponse[]> {
  return get<ResetPolicyResponse[]>('/reset-policies', { signal });
}

export function createResetPolicy(request: ResetPolicyRequest): Promise<ResetPolicyResponse> {
  return post<ResetPolicyResponse>('/reset-policies', request);
}

export function updateResetPolicy(
  resetPolicyId: number,
  request: ResetPolicyPatchRequest,
): Promise<ResetPolicyResponse> {
  return patch<ResetPolicyResponse>(`/reset-policies/${resetPolicyId}`, request);
}
