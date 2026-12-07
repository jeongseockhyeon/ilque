import { useMemo, useState } from 'react';
import { Clock3, Pencil, Plus, RefreshCw } from 'lucide-react';
import type { ResetPolicyResponse } from '../../../api/types';
import { useResetPoliciesQuery } from '../../../hooks/useResetPolicyQuery';
import { EmptyState, ErrorState, LoadingState } from '../../common/DataState';

import './ResetPolicyList.css';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

interface ResetPolicyListProps {
  onCreate?: () => void;
  onEdit?: (policy: ResetPolicyResponse) => void;
}

const resetTypeLabels: Record<ResetPolicyResponse['resetType'], string> = {
  DAILY: '매일',
  WEEKLY: '매주',
  CUSTOM: '사용자 지정',
};

const weekDayLabels: Record<NonNullable<ResetPolicyResponse['weekStartDay']>, string> = {
  MONDAY: '월요일',
  TUESDAY: '화요일',
  WEDNESDAY: '수요일',
  THURSDAY: '목요일',
  FRIDAY: '금요일',
  SATURDAY: '토요일',
  SUNDAY: '일요일',
};

function formatResetTime(resetTime: string): string {
  return resetTime.slice(0, 5);
}

function formatInterval(policy: ResetPolicyResponse): string | null {
  if (policy.resetType !== 'CUSTOM' || policy.interval === null || policy.intervalUnit === null) {
    return null;
  }
  return `${policy.interval}${policy.intervalUnit === 'DAY' ? '일' : '주'}마다`;
}

function formatSchedule(policy: ResetPolicyResponse): string {
  const details = [formatInterval(policy)];
  if (policy.weekStartDay !== null) {
    details.push(`${weekDayLabels[policy.weekStartDay]} 시작`);
  }
  return details.filter((detail): detail is string => detail !== null).join(' · ')
    || '매일 기준';
}

function sortPolicies(policies: ResetPolicyResponse[]): ResetPolicyResponse[] {
  return [...policies].sort((left, right) => {
    if (left.active !== right.active) return left.active ? -1 : 1;
    return left.name.localeCompare(right.name, 'ko');
  });
}

function matchesFilter(policy: ResetPolicyResponse, filter: StatusFilter): boolean {
  if (filter === 'ACTIVE') return policy.active;
  if (filter === 'INACTIVE') return !policy.active;
  return true;
}

function ResetPolicyCard({ policy, onEdit }: { policy: ResetPolicyResponse; onEdit?: (policy: ResetPolicyResponse) => void }) {
  return (
    <li className="reset-policy-card">
      <div className="reset-policy-card__header">
        <div>
          <span className="reset-policy-card__type">{resetTypeLabels[policy.resetType]}</span>
          <h3>{policy.name}</h3>
        </div>
        <span className={`reset-policy-card__status${policy.active ? ' reset-policy-card__status--active' : ''}`}>
          {policy.active ? '활성' : '비활성'}
        </span>
      </div>
      <dl className="reset-policy-card__details">
        <div>
          <dt>초기화 시각</dt>
          <dd>{formatResetTime(policy.resetTime)}</dd>
        </div>
        <div>
          <dt>시간대</dt>
          <dd>{policy.timezone}</dd>
        </div>
        <div>
          <dt>주기</dt>
          <dd>{formatSchedule(policy)}</dd>
        </div>
      </dl>
      {onEdit && (
        <button className="reset-policy-card__edit" type="button" onClick={() => onEdit(policy)}>
          <Pencil aria-hidden="true" size={15} />
          수정
        </button>
      )}
    </li>
  );
}

export function ResetPolicyList({ onCreate, onEdit }: ResetPolicyListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const resetPoliciesQuery = useResetPoliciesQuery();
  const policies = useMemo(
    () => sortPolicies((resetPoliciesQuery.data ?? []).filter((policy) => matchesFilter(policy, statusFilter))),
    [resetPoliciesQuery.data, statusFilter],
  );

  if (resetPoliciesQuery.isLoading) {
    return <LoadingState className="reset-policy-list__state" message="ResetPolicy를 불러오는 중입니다." />;
  }

  if (resetPoliciesQuery.isError) {
    return (
      <ErrorState
        className="reset-policy-list__state"
        message={resetPoliciesQuery.error instanceof Error ? resetPoliciesQuery.error.message : 'ResetPolicy를 불러오지 못했습니다.'}
        onRetry={() => void resetPoliciesQuery.refetch()}
        retrying={resetPoliciesQuery.isFetching}
      />
    );
  }

  return (
    <section className="reset-policy-list" aria-labelledby="reset-policy-list-title">
      <div className="reset-policy-list__heading">
        <div>
          <span className="page-placeholder__eyebrow">RESET POLICY</span>
          <h2 id="reset-policy-list-title">ResetPolicy 관리</h2>
          <p>Quest 주기의 초기화 시각과 시간대를 관리합니다.</p>
        </div>
        {onCreate && (
          <button className="reset-policy-list__create" type="button" onClick={onCreate}>
            <Plus aria-hidden="true" size={17} />
            새 정책
          </button>
        )}
      </div>

      <div className="reset-policy-list__toolbar">
        <div className="reset-policy-list__summary" aria-live="polite">
          <Clock3 aria-hidden="true" size={17} />
          <span>{policies.length}개 정책</span>
          {resetPoliciesQuery.isFetching && <RefreshCw className="reset-policy-list__refreshing" aria-label="목록 갱신 중" size={15} />}
        </div>
        <label className="reset-policy-list__filter">
          상태
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}>
            <option value="ALL">전체</option>
            <option value="ACTIVE">활성</option>
            <option value="INACTIVE">비활성</option>
          </select>
        </label>
      </div>

      {policies.length === 0 ? (
        <EmptyState className="reset-policy-list__state" message={statusFilter === 'ALL' ? '등록된 ResetPolicy가 없습니다.' : '조건에 맞는 ResetPolicy가 없습니다.'} />
      ) : (
        <ul className="reset-policy-list__items">
          {policies.map((policy) => <ResetPolicyCard key={policy.resetPolicyId} policy={policy} onEdit={onEdit} />)}
        </ul>
      )}
    </section>
  );
}
