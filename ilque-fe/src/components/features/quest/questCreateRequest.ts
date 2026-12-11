import { ApiHttpError } from '../../../api/client';
import type { QuestPatchRequest, QuestRequest } from '../../../api/types';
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

export function toQuestPatchRequest(values: QuestBasicFormValues): QuestPatchRequest {
  return {
    title: values.title,
    description: values.description,
    questType: values.questType,
    recurrenceType: values.recurrenceType,
    difficulty: values.difficulty,
    categoryId: values.categoryId,
    resetPolicyId: values.recurrenceType === 'ONCE' ? null : values.resetPolicyId,
    customDays: values.recurrenceType === 'CUSTOM' ? values.customDays : [],
    targetCount: values.questType === 'CHECK' ? values.targetCount : null,
    targetTimeMinutes: values.questType === 'TIME_BASED' ? values.targetTimeMinutes : null,
  };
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
