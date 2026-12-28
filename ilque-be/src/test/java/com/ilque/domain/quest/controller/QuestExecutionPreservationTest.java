package com.ilque.domain.quest.controller;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.entity.ExecutionStatus;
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
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuestExecutionPreservationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ResetPolicyRepository resetPolicyRepository;
    @Autowired private QuestRepository questRepository;
    @Autowired private QuestExecutionRepository questExecutionRepository;
    @Autowired private ExecutionService executionService;
    @Autowired private UserService userService;
    @Autowired private EntityManager entityManager;

    @Test
    void deactivatingAndReactivatingQuestPreservesExistingExecution() throws Exception {
        Category category = categoryRepository.save(Category.builder()
                .name("활성 전환 통합 테스트 분류").active(true).build());
        ResetPolicy resetPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("활성 전환 통합 테스트 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT)
                .timezone("UTC")
                .active(true)
                .build());
        Quest quest = questRepository.save(Quest.create("활성 전환 대상 Quest", "기존 설명",
                QuestType.CHECK, RecurrenceType.DAILY, null, Difficulty.NORMAL,
                3, null, category, resetPolicy, userService.initializeLocalUser()));

        Instant periodStart = Instant.parse("2026-12-20T00:00:00Z");
        Instant periodEnd = Instant.parse("2026-12-21T00:00:00Z");
        Instant completedAt = Instant.parse("2026-12-20T12:00:00Z");
        QuestExecution execution = QuestExecution.create(quest, periodStart, periodEnd);
        execution.complete(3, null, 50, completedAt);
        QuestExecution savedExecution = questExecutionRepository.saveAndFlush(execution);
        Long executionId = savedExecution.getQuestExecutionId();

        entityManager.flush();
        assertThat(quest.getQuestId()).as("저장된 Quest ID").isNotNull();
        assertThat(questRepository.findAll().stream()
                .map(saved -> saved == null ? null : saved.getQuestId())
                .toList())
                .as("같은 테스트 트랜잭션의 Quest ID 목록")
                .contains(quest.getQuestId());
        Quest savedQuest = questRepository.findByQuestId(quest.getQuestId()).orElseThrow();
        assertThat(savedQuest.getQuestId()).isEqualTo(quest.getQuestId());
        assertThat(savedQuest.getTitle()).isEqualTo("활성 전환 대상 Quest");

        mockMvc.perform(patch("/api/quests/{questId}", quest.getQuestId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.active").value(false));

        assertExecutionPreserved(executionId, periodStart, periodEnd, completedAt);

        mockMvc.perform(patch("/api/quests/{questId}", quest.getQuestId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.active").value(true));

        assertExecutionPreserved(executionId, periodStart, periodEnd, completedAt);
        assertThat(questExecutionRepository.count()).isEqualTo(1);
    }

    @Test
    void updatingQuestDefinitionDoesNotRecalculateOrRecreateInProgressExecution() throws Exception {
        Category category = categoryRepository.save(Category.builder()
                .name("정의 변경 통합 테스트 분류").active(true).build());
        ResetPolicy resetPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("정의 변경 통합 테스트 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT)
                .timezone("UTC")
                .active(true)
                .build());
        Quest quest = questRepository.save(Quest.create("변경 전 Quest", "기존 설명",
                QuestType.CHECK, RecurrenceType.DAILY, null, Difficulty.NORMAL,
                3, null, category, resetPolicy, userService.initializeLocalUser()));

        Instant periodStart = Instant.parse("2026-12-20T00:00:00Z");
        Instant periodEnd = Instant.parse("2026-12-21T00:00:00Z");
        Instant startedAt = Instant.parse("2026-12-20T08:00:00Z");
        QuestExecution execution = QuestExecution.create(quest, periodStart, periodEnd);
        execution.recordProgress(2, null, startedAt);
        QuestExecution savedExecution = questExecutionRepository.saveAndFlush(execution);
        Long executionId = savedExecution.getQuestExecutionId();

        mockMvc.perform(patch("/api/quests/{questId}", quest.getQuestId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"변경 후 Quest","targetCount":8,"difficulty":"HARD"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.title").value("변경 후 Quest"))
                .andExpect(jsonPath("$.data.targetCount").value(8));

        entityManager.flush();
        entityManager.clear();

        QuestExecution preservedExecution = questExecutionRepository.findById(executionId).orElseThrow();
        assertThat(preservedExecution.getPeriodStart()).isEqualTo(periodStart);
        assertThat(preservedExecution.getPeriodEnd()).isEqualTo(periodEnd);
        assertThat(preservedExecution.getStatus()).isEqualTo(ExecutionStatus.IN_PROGRESS);
        assertThat(preservedExecution.getStartedAt()).isEqualTo(startedAt);
        assertThat(preservedExecution.getQuestTitleSnapshot()).isEqualTo("변경 전 Quest");
        assertThat(preservedExecution.getTargetCount()).isEqualTo(3);
        assertThat(preservedExecution.getActualCount()).isEqualTo(2);
        assertThat(preservedExecution.getEarnedExp()).isNull();
        assertThat(questExecutionRepository.count()).isEqualTo(1);
    }

    @Test
    void nextExecutionUsesReassignedResetPolicyBoundary() throws Exception {
        Category category = categoryRepository.save(Category.builder()
                .name("ResetPolicy 재할당 통합 테스트 분류").active(true).build());
        ResetPolicy oldPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("기존 자정 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT)
                .timezone("UTC")
                .active(true)
                .build());
        ResetPolicy newPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("변경된 06시 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.of(6, 0))
                .timezone("UTC")
                .active(true)
                .build());
        Quest quest = Quest.create("정책 변경 Quest", null, QuestType.CHECK,
                RecurrenceType.DAILY, null, Difficulty.NORMAL, 1, null,
                category, oldPolicy, userService.initializeLocalUser());
        quest = questRepository.saveAndFlush(quest);
        LocalDate referenceDate = quest.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate().plusDays(2);
        Instant referenceTime = referenceDate.atTime(12, 0).toInstant(ZoneOffset.UTC);
        Instant oldPeriodStart = referenceDate.atStartOfDay().toInstant(ZoneOffset.UTC);

        QuestExecution oldExecution = QuestExecution.create(quest, oldPeriodStart,
                oldPeriodStart.plusSeconds(86_400));
        Instant completedAt = oldPeriodStart.plusSeconds(3_600);
        oldExecution.complete(1, null, 50, completedAt);
        questExecutionRepository.saveAndFlush(oldExecution);
        Long oldExecutionId = oldExecution.getQuestExecutionId();
        quest.markResetProcessed(oldPeriodStart);
        entityManager.flush();

        mockMvc.perform(patch("/api/quests/{questId}", quest.getQuestId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resetPolicyId\":" + newPolicy.getResetPolicyId() + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resetPolicyId").value(newPolicy.getResetPolicyId()));

        assertReassignedPolicyPreservesCompletedExecution(oldExecutionId, oldPeriodStart, completedAt);

        QuestExecution newExecution = executionService.ensureCurrentExecution(
                quest.getQuestId(), referenceTime);

        Instant expectedNewPeriodStart = referenceDate.atTime(6, 0).toInstant(ZoneOffset.UTC);
        assertThat(newExecution.getPeriodStart()).isEqualTo(expectedNewPeriodStart);
        assertThat(newExecution.getPeriodEnd()).isEqualTo(expectedNewPeriodStart.plusSeconds(86_400));
        assertThat(newExecution.getQuestExecutionId()).isNotEqualTo(oldExecution.getQuestExecutionId());
        assertThat(questExecutionRepository.count()).isEqualTo(2);

        QuestExecution samePeriodExecution = executionService.ensureCurrentExecution(
                quest.getQuestId(), referenceTime);
        assertThat(samePeriodExecution.getQuestExecutionId()).isEqualTo(newExecution.getQuestExecutionId());
        assertThat(questExecutionRepository.count()).isEqualTo(2);
        assertReassignedPolicyPreservesCompletedExecution(oldExecutionId, oldPeriodStart, completedAt);
    }

    private void assertReassignedPolicyPreservesCompletedExecution(
            Long executionId, Instant periodStart, Instant completedAt) {
        entityManager.flush();
        entityManager.clear();
        QuestExecution saved = questExecutionRepository.findById(executionId).orElseThrow();
        assertThat(saved.getQuestExecutionId()).isEqualTo(executionId);
        assertThat(saved.getPeriodStart()).isEqualTo(periodStart);
        assertThat(saved.getPeriodEnd()).isEqualTo(periodStart.plusSeconds(86_400));
        assertThat(saved.getStatus()).isEqualTo(ExecutionStatus.COMPLETED);
        assertThat(saved.getActualCount()).isEqualTo(1);
        assertThat(saved.getActualDuration()).isNull();
        assertThat(saved.getEarnedExp()).isEqualTo(50);
        assertThat(saved.getCompletedAt()).isEqualTo(completedAt);
    }

    @ParameterizedTest(name = "{0} Quest에 {1} 정책을 지정하면 저장을 거부한다")
    @CsvSource({"DAILY,WEEKLY", "WEEKLY,DAILY"})
    void patchRejectsIncompatibleResetPolicyWithoutChangingQuest(
            RecurrenceType recurrenceType, ResetType incompatibleType) throws Exception {
        Category category = categoryRepository.save(Category.builder()
                .name("정책 조합 검증 분류").active(true).build());
        ResetType originalType = recurrenceType == RecurrenceType.DAILY ? ResetType.DAILY : ResetType.WEEKLY;
        ResetPolicy originalPolicy = savePolicy("기존 정책", originalType);
        ResetPolicy incompatiblePolicy = savePolicy("불일치 정책", incompatibleType);
        Quest quest = questRepository.saveAndFlush(Quest.create("정책 조합 검증 Quest", "기존 설명",
                QuestType.CHECK, recurrenceType, null, Difficulty.NORMAL, 1, null,
                category, originalPolicy, userService.initializeLocalUser()));
        Long questId = quest.getQuestId();
        Instant referenceTime = quest.getCreatedAt().plusSeconds(8 * 86_400L);

        var response = mockMvc.perform(patch("/api/quests/{questId}", questId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"resetPolicyId\":" + incompatiblePolicy.getResetPolicyId() + "}"))
                .andReturn().getResponse();
        entityManager.flush();
        entityManager.clear();
        Quest savedQuest = questRepository.findByQuestId(questId).orElseThrow();
        Long savedPolicyId = savedQuest.getResetPolicy().getResetPolicyId();
        Throwable executionFailure = response.getStatus() == 200
                ? catchThrowable(() -> executionService.ensureCurrentExecution(questId, referenceTime))
                : null;

        assertThat(response.getStatus())
                .as("PATCH 응답, 저장된 정책 ID=%s, Execution 오류=%s", savedPolicyId, executionFailure)
                .isEqualTo(400);
        assertThat(savedPolicyId).isEqualTo(originalPolicy.getResetPolicyId());
        assertThat(response.getContentAsString()).contains("\"code\":\"BAD_REQUEST\"");
    }

    private ResetPolicy savePolicy(String name, ResetType type) {
        return resetPolicyRepository.save(ResetPolicy.builder()
                .name(name).resetType(type).resetTime(LocalTime.MIDNIGHT).timezone("UTC")
                .weekStartDay(type == ResetType.WEEKLY ? DayOfWeek.MONDAY : null)
                .active(true).build());
    }

    private void assertExecutionPreserved(
            Long executionId,
            Instant periodStart,
            Instant periodEnd,
            Instant completedAt
    ) {
        entityManager.flush();
        entityManager.clear();

        QuestExecution execution = questExecutionRepository.findById(executionId).orElseThrow();
        assertThat(execution.getPeriodStart()).isEqualTo(periodStart);
        assertThat(execution.getPeriodEnd()).isEqualTo(periodEnd);
        assertThat(execution.getStatus()).isEqualTo(ExecutionStatus.COMPLETED);
        assertThat(execution.getActualCount()).isEqualTo(3);
        assertThat(execution.getEarnedExp()).isEqualTo(50);
        assertThat(execution.getCompletedAt()).isEqualTo(completedAt);
    }
}
