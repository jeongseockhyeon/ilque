import { useQuery } from '@tanstack/react-query';
import { fetchResetPolicies, resetPoliciesQueryKey } from '../services/resetPolicyService';

export function useResetPoliciesQuery() {
  return useQuery({
    queryKey: resetPoliciesQueryKey,
    queryFn: ({ signal }) => fetchResetPolicies(signal),
  });
}
