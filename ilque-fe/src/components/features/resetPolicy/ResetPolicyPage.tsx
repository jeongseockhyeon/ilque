import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { ResetPolicyCreateForm } from './ResetPolicyCreateForm';
import { ResetPolicyList } from './ResetPolicyList';

import './ResetPolicyPage.css';

type ResetPolicyView = 'list' | 'create';

export function ResetPolicyPage() {
  const [view, setView] = useState<ResetPolicyView>('list');
  const [showSuccess, setShowSuccess] = useState(false);

  const showList = () => {
    setView('list');
    setShowSuccess(false);
  };

  const handleCreateSuccess = () => {
    setView('list');
    setShowSuccess(true);
  };

  return (
    <div className="reset-policy-page">
      {view === 'create' ? (
        <>
          <button className="reset-policy-page__back" type="button" onClick={showList}>
            <ArrowLeft aria-hidden="true" size={16} />
            ResetPolicy 목록으로 돌아가기
          </button>
          <ResetPolicyCreateForm onCancel={showList} onSuccess={handleCreateSuccess} />
        </>
      ) : (
        <>
          {showSuccess && (
            <p className="reset-policy-page__success" role="status">
              <CheckCircle2 aria-hidden="true" size={17} />
              ResetPolicy가 생성되었습니다.
            </p>
          )}
          <ResetPolicyList onCreate={() => { setShowSuccess(false); setView('create'); }} />
        </>
      )}
    </div>
  );
}
