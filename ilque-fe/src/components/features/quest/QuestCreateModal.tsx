import { useState } from 'react';
import { CheckCircle2, Plus, X } from 'lucide-react';
import { useQuestMutation } from '../../../hooks/useQuestMutation';
import { QuestCreateForm, type QuestBasicFormValues } from './QuestCreateForm';
import { toQuestFormErrors, toQuestRequest } from './questCreateRequest';

import './QuestCreateModal.css';

interface QuestCreateModalProps {
  context: 'today' | 'game';
}

export function QuestCreateModal({ context }: QuestCreateModalProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const mutation = useQuestMutation();

  const close = () => {
    if (mutation.create.isPending) return;
    if (isDirty && !window.confirm('작성 중인 Quest가 있습니다. 화면을 닫으시겠습니까?')) return;
    setIsOpen(false);
    setIsDirty(false);
    mutation.create.reset();
  };

  const submit = async (values: QuestBasicFormValues) => {
    await mutation.create.mutateAsync(toQuestRequest(values));
    setIsOpen(false);
    setIsDirty(false);
    setShowSuccess(true);
  };

  const isToday = context === 'today';

  return (
    <>
      {showSuccess && <span className="quest-create-modal__success" role="status"><CheckCircle2 aria-hidden="true" size={15} /> 생성됨</span>}
      <button className="quest-create-modal__open" type="button" onClick={() => { setShowSuccess(false); setIsOpen(true); }} disabled={isOpen}>
        <Plus aria-hidden="true" size={16} />
        Quest 추가
      </button>
      {isOpen && (
        <div className="quest-create-modal__backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          <section className="quest-create-modal" role="dialog" aria-modal="true" aria-labelledby={`${context}-quest-create-modal-title`}>
            <header className="quest-create-modal__header">
              <div><span className="page-placeholder__eyebrow">{isToday ? 'TODAY QUEST' : 'GAME QUEST'}</span><h2 id={`${context}-quest-create-modal-title`}>{isToday ? '오늘의 Quest 추가' : 'Game Quest 추가'}</h2><p>{isToday ? '새로운 Quest를 등록하고 오늘의 흐름에 추가하세요.' : 'Game Quest를 등록하고 Category와 ResetPolicy를 연결하세요.'}</p></div>
              <button type="button" aria-label="Quest 생성 닫기" onClick={close} disabled={mutation.create.isPending}><X aria-hidden="true" size={19} /></button>
            </header>
            <QuestCreateForm onCancel={close} onSubmit={submit} isSubmitting={mutation.create.isPending} submitError={mutation.create.error?.message ?? null} submitFieldErrors={toQuestFormErrors(mutation.create.error)} onDirtyChange={setIsDirty} />
          </section>
        </div>
      )}
    </>
  );
}
