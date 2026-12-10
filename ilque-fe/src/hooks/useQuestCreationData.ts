import { useCategoriesQuery } from './useCalendarManagementQuery';
import { useResetPoliciesQuery } from './useResetPolicyQuery';

export function useQuestCreationData() {
  const categoriesQuery = useCategoriesQuery();
  const resetPoliciesQuery = useResetPoliciesQuery();

  return {
    categoriesQuery,
    resetPoliciesQuery,
    activeCategories: categoriesQuery.data?.filter((category) => category.active) ?? [],
    activeResetPolicies: resetPoliciesQuery.data?.filter((policy) => policy.active) ?? [],
  };
}
