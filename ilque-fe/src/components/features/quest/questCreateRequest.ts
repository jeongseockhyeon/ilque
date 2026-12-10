import { ApiHttpError } from '../../../api/client';
import type { QuestRequest } from '../../../api/types';
import type { QuestBasicFormValues, QuestFormErrors } from './QuestCreateForm';

export function toQuestRequest(values: QuestBasicFormValues): QuestRequest {
  const request: QuestRequest = {
    title: values.title,
    description: values.description,
    questType: values.questType,
    recurrenceType: values.recurrenceType,
    difficulty: values.difficulty,
    categoryId: values.categoryId,
  };
  if (values.resetPolicyId !== null) request.resetPolicyId = values.resetPolicyId;
  if (values.customDays.length > 0) request.customDays = values.customDays;
  if (values.targetCount !== null) request.targetCount = values.targetCount;
  if (values.targetTimeMinutes !== null) request.targetTimeMinutes = values.targetTimeMinutes;
  return request;
}

export function toQuestFormErrors(error: unknown): QuestFormErrors {
  if (!(error instanceof ApiHttpError) || error.details === null) return {};
  const errors: QuestFormErrors = {};
  for (const detail of error.details) {
    if (['title', 'description', 'categoryId', 'resetPolicyId', 'customDays', 'targetCount', 'targetTimeMinutes'].includes(detail.field)) {
      errors[detail.field as keyof QuestFormErrors] = detail.message;
    }
  }
  return errors;
}
