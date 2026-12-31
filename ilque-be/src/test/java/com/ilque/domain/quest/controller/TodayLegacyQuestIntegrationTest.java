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
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class TodayLegacyQuestIntegrationTest {
    @Autowired private MockMvc mvc;
    @Autowired private CategoryRepository categories;
    @Autowired private ResetPolicyRepository policies;
    @Autowired private QuestRepository quests;
    @Autowired private QuestExecutionRepository executions;
    @Autowired private UserService users;
    @Autowired private EntityManager entityManager;
    @Autowired private JdbcTemplate jdbc;

    @Test
    void todayReturnsValidQuestsAndWarnsWithoutChangingLegacyDataOrHistory() throws Exception {
        Category category = categories.save(Category.builder().name("Today 검증").active(true).build());
        ResetPolicy daily = policies.save(ResetPolicy.builder().name("일간").resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build());
        ResetPolicy weekly = policies.save(ResetPolicy.builder().name("주간").resetType(ResetType.WEEKLY)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").weekStartDay(DayOfWeek.MONDAY).active(true).build());
        var user = users.initializeLocalUser();
        Quest valid = quests.saveAndFlush(Quest.create("정상 Quest", null, QuestType.CHECK, RecurrenceType.DAILY,
                null, Difficulty.NORMAL, 1, null, category, daily, user));
        Quest invalid = quests.saveAndFlush(Quest.create("기존 부적합 Quest", null, QuestType.CHECK,
                RecurrenceType.DAILY, null, Difficulty.NORMAL, 1, null, category, daily, user));
        Instant start = Instant.parse("2025-01-01T00:00:00Z");
        QuestExecution history = QuestExecution.create(invalid, start, start.plusSeconds(86400));
        history.complete(1, null, 50, start.plusSeconds(3600));
        Long historyId = executions.saveAndFlush(history).getQuestExecutionId();
        Long validId = valid.getQuestId();
        Long invalidId = invalid.getQuestId();
        Long weeklyId = weekly.getResetPolicyId();
        jdbc.update("UPDATE quest SET reset_policy_id = ? WHERE quest_id = ?", weeklyId, invalidId);
        entityManager.clear();

        mvc.perform(get("/api/today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.executions.length()").value(1))
                .andExpect(jsonPath("$.data.executions[0].questId").value(validId))
                .andExpect(jsonPath("$.data.warnings.length()").value(1))
                .andExpect(jsonPath("$.data.warnings[0].questId").value(invalidId))
                .andExpect(jsonPath("$.data.warnings[0].title").value("기존 부적합 Quest"))
                .andExpect(jsonPath("$.data.warnings[0].message").isString());

        entityManager.flush();
        entityManager.clear();
        assertThat(quests.findById(invalidId).orElseThrow().getResetPolicy().getResetPolicyId()).isEqualTo(weeklyId);
        QuestExecution saved = executions.findById(historyId).orElseThrow();
        assertThat(saved.getPeriodStart()).isEqualTo(start);
        assertThat(saved.getPeriodEnd()).isEqualTo(start.plusSeconds(86400));
        assertThat(saved.getStatus()).isEqualTo(history.getStatus());
        assertThat(saved.getActualCount()).isEqualTo(1);
        assertThat(saved.getEarnedExp()).isEqualTo(50);
        assertThat(executions.count()).isEqualTo(2);
    }
}
