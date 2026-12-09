import { useState } from 'react';
import { CheckCircle2, Plus, X } from 'lucide-react';
import type { QuestRequest } from '../../../api/types';
import { useQuestMutation } from '../../../hooks/useQuestMutation';
import { QuestCreateForm, type QuestBasicFormValues } from './QuestCreateForm';

import './QuestCreatePage.css';

interface QuestCreatePageProps {
  context: 'today' | 'game';
}

function toQuestRequest(values: QuestBasicFormValues): QuestRequest {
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

export function QuestCreatePage({ context }: QuestCreatePageProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const mutation = useQuestMutation();

  const close = () => {
    if (mutation.create.isPending) return;
    setIsOpen(false);
    mutation.create.reset();
  };

  const submit = async (values: QuestBasicFormValues) => {
    await mutation.create.mutateAsync(toQuestRequest(values));
    setIsOpen(false);
    setShowSuccess(true);
  };

  const title = context === 'today' ? '오늘의 Quest 추가' : 'Quest 추가';
  const description = context === 'today' ? '새로운 반복 Quest를 등록하고 오늘의 흐름에 추가하세요.' : 'Category와 ResetPolicy를 연결해 Quest를 등록하세요.';

  return (
    <section className="quest-create-page" aria-labelledby={`${context}-quest-create-title`}>
      <div className="quest-create-page__header">
        <div>
          <span className="page-placeholder__eyebrow">QUEST CREATION</span>
          <h2 id={`${context}-quest-create-title`}>{title}</h2>
          <p>{description}</p>
        </div>
        <button className="quest-create-page__open" type="button" onClick={() => { setShowSuccess(false); setIsOpen(true); }} disabled={isOpen}>
          <Plus aria-hidden="true" size={17} />
          Quest 생성
        </button>
      </div>
      {showSuccess && <p className="quest-create-page__success" role="status"><CheckCircle2 aria-hidden="true" size={17} /> Quest가 생성되었습니다.</p>}
      {isOpen && (
        <div className="quest-create-page__form-panel">
          <div className="quest-create-page__form-header">
            <h3>새 Quest</h3>
            <button type="button" aria-label="Quest 생성 닫기" onClick={close} disabled={mutation.create.isPending}><X aria-hidden="true" size={18} /></button>
          </div>
          <QuestCreateForm onCancel={close} onSubmit={submit} isSubmitting={mutation.create.isPending} submitError={mutation.create.error?.message ?? null} />
        </div>
      )}
    </section>
  );
}
