package com.ilque.domain.quest.controller;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.entity.QuestExecution;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.execution.service.ExecutionService;
import com.ilque.domain.quest.entity.Difficulty;
import com.ilque.domain.quest.entity.Quest;
import com.ilque.domain.quest.entity.QuestType;
import com.ilque.domain.quest.entity.RecurrenceType;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.resetpolicy.repository.ResetPolicyRepository;
import com.ilque.domain.user.service.UserService;
import com.ilque.global.error.BadRequestException;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuestPolicyCompatibilityIntegrationTest {
    @Autowired private MockMvc mockMvc;
    @Autowired private CategoryRepository categories;
    @Autowired private ResetPolicyRepository policies;
    @Autowired private QuestRepository quests;
    @Autowired private QuestExecutionRepository executions;
    @Autowired private ExecutionService executionService;
    @Autowired private UserService users;
    @Autowired private EntityManager entityManager;
    @Autowired private JdbcTemplate jdbc;

    @ParameterizedTest
    @CsvSource({"DAILY,DAILY", "WEEKLY,WEEKLY", "CUSTOM,DAILY", "ONCE,NONE"})
    void createsCompatibleQuests(RecurrenceType recurrence, String policyType) throws Exception {
        Category category = saveCategory();
        Long policyId = policyType.equals("NONE") ? null : savePolicy(ResetType.valueOf(policyType)).getResetPolicyId();
        mockMvc.perform(post("/api/quests").contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(category.getCategoryId(), recurrence, policyId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.recurrenceType").value(recurrence.name()));
    }

    @ParameterizedTest
    @CsvSource({"DAILY,WEEKLY", "WEEKLY,DAILY", "CUSTOM,WEEKLY"})
    void rejectsIncompatibleCreation(RecurrenceType recurrence, ResetType policyType) throws Exception {
        Category category = saveCategory();
        ResetPolicy policy = savePolicy(policyType);
        long count = quests.count();
        mockMvc.perform(post("/api/quests").contentType(MediaType.APPLICATION_JSON)
                        .content(createBody(category.getCategoryId(), recurrence, policy.getResetPolicyId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"));
        assertThat(quests.count()).isEqualTo(count);
    }

    @Test
    void rejectedPatchPreservesDefinitionAndExecution() throws Exception {
        ResetPolicy daily = savePolicy(ResetType.DAILY);
        ResetPolicy weekly = savePolicy(ResetType.WEEKLY);
        Quest quest = quests.saveAndFlush(Quest.create("기존 제목", "기존 설명", QuestType.CHECK,
                RecurrenceType.DAILY, null, Difficulty.NORMAL, 3, null, saveCategory(), daily,
                users.initializeLocalUser()));
        Instant start = Instant.parse("2026-12-20T00:00:00Z");
        Instant end = start.plusSeconds(86400);
        QuestExecution execution = QuestExecution.create(quest, start, end);
        execution.complete(3, null, 50, start.plusSeconds(3600));
        Long executionId = executions.saveAndFlush(execution).getQuestExecutionId();
        Long questId = quest.getQuestId();
        mockMvc.perform(patch("/api/quests/{id}", questId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"변경 제목\",\"resetPolicyId\":" + weekly.getResetPolicyId() + "}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"));
        entityManager.flush();
        entityManager.clear();
        Quest saved = quests.findById(questId).orElseThrow();
        assertThat(saved.getTitle()).isEqualTo("기존 제목");
        assertThat(saved.getRecurrenceType()).isEqualTo(RecurrenceType.DAILY);
        assertThat(saved.getResetPolicy().getResetPolicyId()).isEqualTo(daily.getResetPolicyId());
        QuestExecution preserved = executions.findById(executionId).orElseThrow();
        assertThat(preserved.getPeriodStart()).isEqualTo(start);
        assertThat(preserved.getPeriodEnd()).isEqualTo(end);
        assertThat(preserved.getStatus()).isEqualTo(execution.getStatus());
        assertThat(preserved.getActualCount()).isEqualTo(3);
        assertThat(preserved.getEarnedExp()).isEqualTo(50);
    }

    @Test
    void existingInvalidDataIsRejectedByExecutionAndCanBeCorrected() throws Exception {
        ResetPolicy daily = savePolicy(ResetType.DAILY);
        ResetPolicy weekly = savePolicy(ResetType.WEEKLY);
        Quest quest = quests.saveAndFlush(Quest.create("기존 데이터", null, QuestType.CHECK,
                RecurrenceType.DAILY, null, Difficulty.NORMAL, 1, null, saveCategory(), daily,
                users.initializeLocalUser()));
        Long questId = quest.getQuestId();
        jdbc.update("UPDATE quest SET reset_policy_id = ? WHERE quest_id = ?", weekly.getResetPolicyId(), questId);
        entityManager.clear();
        assertThatThrownBy(() -> executionService.ensureCurrentExecution(questId, Instant.now()))
                .isInstanceOf(BadRequestException.class);
        mockMvc.perform(patch("/api/quests/{id}", questId).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resetPolicyId\":" + daily.getResetPolicyId() + "}"))
                .andExpect(status().isOk());
        entityManager.flush();
        entityManager.clear();
        assertThat(quests.findById(questId).orElseThrow().getResetPolicy().getResetPolicyId())
                .isEqualTo(daily.getResetPolicyId());
    }

    private Category saveCategory() {
        return categories.save(Category.builder().name("정책 검증 분류").active(true).build());
    }

    private ResetPolicy savePolicy(ResetType type) {
        return policies.save(ResetPolicy.builder().name("정책 검증 " + type).resetType(type)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true)
                .weekStartDay(type == ResetType.WEEKLY ? DayOfWeek.MONDAY : null).build());
    }

    private String createBody(Long categoryId, RecurrenceType recurrence, Long policyId) {
        String days = recurrence == RecurrenceType.CUSTOM ? ",\"customDays\":[\"MONDAY\"]" : "";
        return """
                {"title":"정책 검증 Quest","questType":"CHECK","recurrenceType":"%s",
                 "difficulty":"NORMAL","categoryId":%d,"resetPolicyId":%s,"targetCount":1%s}
                """.formatted(recurrence, categoryId, policyId, days);
    }
}
