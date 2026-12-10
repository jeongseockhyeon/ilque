import { QuestCreateModal } from './QuestCreateModal';

import './QuestCreatePage.css';

export function QuestCreatePage() {
  return (
    <section className="quest-create-page" aria-labelledby="game-quest-create-title">
      <div className="quest-create-page__header">
        <div>
          <span className="page-placeholder__eyebrow">GAME QUEST</span>
          <h2 id="game-quest-create-title">Game Quest</h2>
          <p>게임별 Category와 ResetPolicy를 연결해 반복 Quest를 관리하세요.</p>
        </div>
        <QuestCreateModal context="game" />
      </div>
    </section>
  );
}
