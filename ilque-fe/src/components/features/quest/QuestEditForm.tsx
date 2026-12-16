import { useMemo } from 'react';
import type { QuestDetailResponse, QuestPatchRequest } from '../../../api/types';
import { QuestCreateForm, type QuestBasicFormValues, type QuestFormErrors } from './QuestCreateForm';
import { toQuestPatchRequest } from './questCreateRequest';

interface QuestEditFormProps {
  quest: QuestDetailResponse;
  onCancel?: () => void;
  onSubmit: (request: QuestPatchRequest) => void | Promise<void>;
  isSubmitting?: boolean;
  submitError?: string | null;
  submitFieldErrors?: QuestFormErrors;
  onDirtyChange?: (dirty: boolean) => void;
}

export function QuestEditForm({ quest, onCancel, onSubmit, isSubmitting = false, submitError = null, submitFieldErrors = {}, onDirtyChange }: QuestEditFormProps) {
  const initialValues = useMemo<QuestBasicFormValues>(() => ({
    title: quest.title,
    description: quest.description,
    questType: quest.questType,
    difficulty: quest.difficulty,
    recurrenceType: quest.recurrenceType,
    categoryId: quest.categoryId ?? 0,
    resetPolicyId: quest.resetPolicyId,
    customDays: [...quest.customDays],
    targetCount: quest.targetCount,
    targetTimeMinutes: quest.targetTimeMinutes,
  }), [quest]);

  return (
    <QuestCreateForm
      key={JSON.stringify(initialValues)}
      initialValues={initialValues}
      submitLabel="Quest 저장"
      submittingLabel="저장 중…"
      onCancel={onCancel}
      onSubmit={(values) => onSubmit(toQuestPatchRequest(values))}
      isSubmitting={isSubmitting}
      submitError={submitError}
      submitFieldErrors={submitFieldErrors}
      onDirtyChange={onDirtyChange}
    />
  );
}
