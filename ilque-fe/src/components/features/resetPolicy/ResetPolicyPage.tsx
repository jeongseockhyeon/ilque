import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ResetPolicyCreateForm } from './ResetPolicyCreateForm';
import { ResetPolicyEditForm } from './ResetPolicyEditForm';
import { ResetPolicyList } from './ResetPolicyList';
import type { ResetPolicyResponse } from '../../../api/types';

import './ResetPolicyPage.css';

type ResetPolicyView = 'list' | 'create' | 'edit';

export function ResetPolicyPage() {
  const [view, setView] = useState<ResetPolicyView>('list');
  const [selectedPolicy, setSelectedPolicy] = useState<ResetPolicyResponse | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isFormDirty, setIsFormDirty] = useState(false);

  const showList = () => {
    setView('list');
    setShowSuccess(false);
    setIsFormDirty(false);
  };

  const handleBack = () => {
    if (isFormDirty && !window.confirm('작성 중인 변경 사항이 있습니다. 화면을 나가시겠습니까?')) return;
    showList();
  };

  const handleCreateSuccess = () => {
    setView('list');
    setShowSuccess(true);
    setIsFormDirty(false);
  };

  const handleEdit = (policy: ResetPolicyResponse) => {
    setSelectedPolicy(policy);
    setShowSuccess(false);
    setView('edit');
  };

  const handleEditSuccess = () => {
    setView('list');
    setSelectedPolicy(null);
    setShowSuccess(true);
    setIsFormDirty(false);
  };

  return (
    <div className="reset-policy-page">
      {view === 'create' ? (
        <>
          <button className="reset-policy-page__back" type="button" onClick={handleBack}>
            <ArrowLeft aria-hidden="true" size={16} />
            ResetPolicy 목록으로 돌아가기
          </button>
          <ResetPolicyCreateForm onCancel={handleBack} onSuccess={handleCreateSuccess} onDirtyChange={setIsFormDirty} />
        </>
      ) : view === 'edit' && selectedPolicy !== null ? (
        <>
          <button className="reset-policy-page__back" type="button" onClick={handleBack}>
            <ArrowLeft aria-hidden="true" size={16} />
            ResetPolicy 목록으로 돌아가기
          </button>
          <ResetPolicyEditForm policy={selectedPolicy} onCancel={handleBack} onSuccess={handleEditSuccess} onDirtyChange={setIsFormDirty} />
        </>
      ) : (
        <>
          {showSuccess && (
            <p className="reset-policy-page__success" role="status">
              <CheckCircle2 aria-hidden="true" size={17} />
              ResetPolicy가 생성되었습니다.
            </p>
          )}
          <ResetPolicyList
            onCreate={() => { setShowSuccess(false); setView('create'); }}
            onEdit={handleEdit}
          />
        </>
      )}
    </div>
  );
}
