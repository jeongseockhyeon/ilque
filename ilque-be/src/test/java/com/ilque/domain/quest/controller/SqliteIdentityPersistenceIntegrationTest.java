package com.ilque.domain.quest.controller;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.entity.QuestExecution;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.quest.entity.Difficulty;
import com.ilque.domain.quest.entity.Quest;
import com.ilque.domain.quest.entity.QuestType;
import com.ilque.domain.quest.entity.RecurrenceType;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.resetpolicy.repository.ResetPolicyRepository;
import com.ilque.domain.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalTime;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@Transactional
class SqliteIdentityPersistenceIntegrationTest {

    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ResetPolicyRepository resetPolicyRepository;
    @Autowired private QuestRepository questRepository;
    @Autowired private QuestExecutionRepository questExecutionRepository;
    @Autowired private UserService userService;
    @Autowired private JdbcTemplate jdbcTemplate;

    @Test
    void generatedIdsAreStoredInTheirSqlitePrimaryKeyColumns() {
        Category category = categoryRepository.save(Category.builder()
                .name("SQLite ID 저장 검증 분류")
                .active(true)
                .build());
        ResetPolicy resetPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("SQLite ID 저장 검증 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT)
                .timezone("UTC")
                .active(true)
                .build());
        Quest quest = questRepository.save(Quest.create(
                "SQLite ID 저장 검증 Quest",
                null,
                QuestType.CHECK,
                RecurrenceType.DAILY,
                Set.of(),
                Difficulty.NORMAL,
                1,
                null,
                category,
                resetPolicy,
                userService.initializeLocalUser()));
        QuestExecution questExecution = questExecutionRepository.save(
                QuestExecution.create(quest, Instant.parse("2026-12-20T00:00:00Z"), null));

        questExecutionRepository.flush();

        assertThat(readStoredId("category", "category_id")).isEqualTo(category.getCategoryId());
        assertThat(readStoredId("reset_policy", "reset_policy_id")).isEqualTo(resetPolicy.getResetPolicyId());
        assertThat(readStoredId("quest", "quest_id")).isEqualTo(quest.getQuestId());
        assertThat(readStoredId("quest_execution", "quest_execution_id"))
                .isEqualTo(questExecution.getQuestExecutionId());
        assertThat(questRepository.findByQuestId(quest.getQuestId())).isPresent();
    }

    private Long readStoredId(String tableName, String idColumn) {
        return jdbcTemplate.queryForObject(
                "SELECT " + idColumn + " FROM " + tableName + " ORDER BY rowid DESC LIMIT 1",
                Long.class);
    }
}
