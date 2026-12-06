import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ResetPolicyResponse } from '../api/types';
import {
  createResetPolicy,
  resetPoliciesQueryKey,
  type ResetPolicyPatchRequest,
  type ResetPolicyRequest,
  updateResetPolicy,
} from '../services/resetPolicyService';

export function useResetPolicyMutation() {
  const queryClient = useQueryClient();

  const invalidateResetPolicies = async () => {
    await queryClient.invalidateQueries({ queryKey: resetPoliciesQueryKey });
  };

  const create = useMutation<ResetPolicyResponse, Error, ResetPolicyRequest>({
    mutationFn: createResetPolicy,
    onSuccess: invalidateResetPolicies,
  });

  const update = useMutation<
    ResetPolicyResponse,
    Error,
    { resetPolicyId: number; request: ResetPolicyPatchRequest }
  >({
    mutationFn: ({ resetPolicyId, request }) => updateResetPolicy(resetPolicyId, request),
    onSuccess: invalidateResetPolicies,
  });

  return { create, update };
}
