package com.ilque.domain.quest.service;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.quest.dto.QuestRequest;
import com.ilque.domain.quest.dto.QuestPatchRequest;
import com.ilque.domain.quest.dto.QuestResetPolicyRequest;
import com.ilque.domain.quest.entity.Difficulty;
import com.ilque.domain.quest.entity.QuestType;
import com.ilque.domain.quest.entity.RecurrenceType;
import com.ilque.domain.quest.entity.Quest;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.resetpolicy.repository.ResetPolicyRepository;
import com.ilque.domain.user.entity.User;
import com.ilque.domain.user.service.UserService;
import com.ilque.global.error.BadRequestException;
import com.ilque.global.error.ResourceNotFoundException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalTime;
import java.time.DayOfWeek;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class QuestServiceValidationTest {

    @Mock private QuestRepository questRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private ResetPolicyRepository resetPolicyRepository;
    @Mock private UserService userService;
    @Mock private QuestExecutionRepository questExecutionRepository;

    @InjectMocks
    private QuestService questService;

    @Test
    @DisplayName("생성 요청 본문이 없으면 의존성 호출 전에 거부한다")
    void createRejectsMissingRequestBodyBeforeAccessingDependencies() {
        assertThatThrownBy(() -> questService.create(null))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("요청 본문은 필수입니다.");

        verifyNoInteractions(questRepository, categoryRepository, resetPolicyRepository,
                userService, questExecutionRepository);
    }

    @Test
    @DisplayName("존재하지 않는 Category 참조는 리소스 미존재 오류로 거부한다")
    void createRejectsUnknownCategoryReference() {
        when(categoryRepository.findById(10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> questService.create(requestWithCategoryAndPolicy(10L, 20L)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("해당 Category를 찾을 수 없습니다.");

        verifyNoInteractions(resetPolicyRepository, questRepository, userService);
    }

    @Test
    @DisplayName("비활성 Category 참조는 잘못된 요청으로 거부한다")
    void createRejectsInactiveCategoryReference() {
        when(categoryRepository.findById(10L)).thenReturn(Optional.of(
                Category.builder().categoryId(10L).name("비활성 분류").active(false).build()));

        assertThatThrownBy(() -> questService.create(requestWithCategoryAndPolicy(10L, 20L)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("비활성 Category는 Quest에 사용할 수 없습니다.");

        verifyNoInteractions(resetPolicyRepository, questRepository, userService);
    }

    @Test
    @DisplayName("비활성 ResetPolicy 참조는 잘못된 요청으로 거부한다")
    void createRejectsInactiveResetPolicyReference() {
        when(categoryRepository.findById(10L)).thenReturn(Optional.of(
                Category.builder().categoryId(10L).name("게임").active(true).build()));
        when(resetPolicyRepository.findById(20L)).thenReturn(Optional.of(ResetPolicy.builder()
                .resetPolicyId(20L)
                .name("비활성 일일 정책")
                .resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT)
                .timezone("UTC")
                .active(false)
                .build()));

        assertThatThrownBy(() -> questService.create(requestWithCategoryAndPolicy(10L, 20L)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("비활성 ResetPolicy는 Quest에 사용할 수 없습니다.");

        verifyNoInteractions(questRepository, userService);
    }

    @Test
    @DisplayName("유효한 Category와 ResetPolicy로 Quest를 생성해 저장한다")
    void createSavesQuestWithValidReferences() {
        Category category = Category.builder()
                .categoryId(10L).name("게임").active(true).build();
        ResetPolicy resetPolicy = ResetPolicy.builder()
                .resetPolicyId(20L).name("일일 초기화").resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build();
        User user = User.builder().userId(1L).displayName("Local User").build();

        when(categoryRepository.findById(10L)).thenReturn(Optional.of(category));
        when(resetPolicyRepository.findById(20L)).thenReturn(Optional.of(resetPolicy));
        when(userService.initializeLocalUser()).thenReturn(user);
        when(questRepository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        var saved = questService.create(requestWithCategoryAndPolicy(10L, 20L));

        assertThat(saved.getTitle()).isEqualTo("의뢰");
        assertThat(saved.getQuestType()).isEqualTo(QuestType.CHECK);
        assertThat(saved.getRecurrenceType()).isEqualTo(RecurrenceType.DAILY);
        assertThat(saved.getCategory()).isSameAs(category);
        assertThat(saved.getResetPolicy()).isSameAs(resetPolicy);
        assertThat(saved.getUser()).isSameAs(user);
        assertThat(saved.getTargetCount()).isEqualTo(1);
        verify(questRepository).save(any());
    }

    @Test
    @DisplayName("CHECK 목표 횟수가 1 미만이면 Quest를 저장하지 않는다")
    void createRejectsNonPositiveCheckTarget() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, null, null, 0, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("CHECK targetCount은 1 이상이어야 합니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("TIME_BASED 목표 시간이 1 미만이면 Quest를 저장하지 않는다")
    void createRejectsNonPositiveTimeBasedTarget() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.TIME_BASED, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, null, null, null, 0);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("TIME_BASED targetTimeMinutes은 1 이상이어야 합니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("CHECK Quest에 시간 목표가 함께 있으면 저장하지 않는다")
    void createRejectsTimeTargetForCheckQuest() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, null, null, 1, 5);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("CHECK Quest의 targetTimeMinutes는 null이어야 합니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("TIME_BASED Quest에 횟수 목표가 함께 있으면 저장하지 않는다")
    void createRejectsCountTargetForTimeBasedQuest() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.TIME_BASED, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, null, null, 1, 5);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("TIME_BASED Quest의 targetCount는 null이어야 합니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("ONCE Quest에 ResetPolicy ID가 지정되면 저장하지 않는다")
    void createRejectsResetPolicyForOnceQuest() {
        prepareActiveCategory();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.ONCE,
                Difficulty.NORMAL, 10L, 20L, null, null, 1, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("ONCE Quest에는 ResetPolicy를 지정할 수 없습니다.");

        verifyNoInteractions(resetPolicyRepository);
        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("반복 Quest에 ResetPolicy가 없으면 저장하지 않는다")
    void createRejectsMissingResetPolicyForRecurringQuest() {
        prepareActiveCategory();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, null, null, null, 1, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("반복 Quest에는 resetPolicyId 또는 resetPolicy가 필요합니다.");

        verifyNoInteractions(resetPolicyRepository);
        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("반복 Quest에 ResetPolicy ID와 설정을 함께 지정하면 저장하지 않는다")
    void createRejectsDuplicateResetPolicyInputs() {
        prepareActiveCategory();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, validInlineResetPolicy(), null, 1, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("resetPolicyId와 resetPolicy는 함께 사용할 수 없습니다.");

        verifyNoInteractions(resetPolicyRepository);
        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("CUSTOM이 아닌 Quest에 반복 요일이 지정되면 저장하지 않는다")
    void createRejectsCustomDaysForNonCustomRecurrence() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, 20L, null, Set.of(DayOfWeek.MONDAY), 1, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("CUSTOM이 아닌 Quest에서는 customDays를 사용할 수 없습니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("CUSTOM Quest에 반복 요일이 비어 있으면 저장하지 않는다")
    void createRejectsEmptyCustomDays() {
        prepareActiveReferences();
        QuestRequest request = new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.CUSTOM,
                Difficulty.NORMAL, 10L, 20L, null, Set.of(), 1, null);

        assertThatThrownBy(() -> questService.create(request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("CUSTOM Quest는 customDays가 하나 이상 필요합니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("인라인 ResetPolicy의 resetTime 명시적 null은 거부한다")
    void createRejectsExplicitNullResetTime() {
        prepareActiveCategory();
        QuestResetPolicyRequest policy = validInlineResetPolicy();
        policy.setResetTime(null);

        assertThatThrownBy(() -> questService.create(requestWithInlinePolicy(policy)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("resetTime은 null일 수 없습니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("DAILY 인라인 ResetPolicy에 CUSTOM interval을 지정하면 거부한다")
    void createRejectsCustomIntervalForDailyPolicy() {
        prepareActiveCategory();
        QuestResetPolicyRequest policy = validInlineResetPolicy();
        policy.setInterval(2);

        assertThatThrownBy(() -> questService.create(requestWithInlinePolicy(policy)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("해당 resetType에서는 CUSTOM 전용 필드를 사용할 수 없습니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("DAILY 인라인 ResetPolicy에 weekStartDay를 지정하면 거부한다")
    void createRejectsWeekStartDayForDailyPolicy() {
        prepareActiveCategory();
        QuestResetPolicyRequest policy = validInlineResetPolicy();
        policy.setWeekStartDay(DayOfWeek.MONDAY);

        assertThatThrownBy(() -> questService.create(requestWithInlinePolicy(policy)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("해당 resetType에서는 weekStartDay를 사용할 수 없습니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("잘못된 timezone을 가진 인라인 ResetPolicy는 거부한다")
    void createRejectsInvalidInlinePolicyTimezone() {
        prepareActiveCategory();
        QuestResetPolicyRequest policy = validInlineResetPolicy();
        policy.setTimezone("Not/A_Real_Zone");

        assertThatThrownBy(() -> questService.create(requestWithInlinePolicy(policy)))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("유효하지 않은 timezone입니다.");

        verify(questRepository, never()).save(any());
    }

    @Test
    @DisplayName("Quest 부분 수정은 전달된 제목만 변경하고 나머지 정의를 보존한다")
    void patchUpdatesOnlyProvidedTitle() {
        Quest quest = existingDailyQuest();
        when(questRepository.findByQuestId(30L)).thenReturn(Optional.of(quest));
        QuestPatchRequest request = new QuestPatchRequest();
        request.setTitle("수정된 의뢰");

        var response = questService.patchResponse(30L, request);

        assertThat(response.title()).isEqualTo("수정된 의뢰");
        assertThat(response.questType()).isEqualTo(QuestType.CHECK);
        assertThat(response.recurrenceType()).isEqualTo(RecurrenceType.DAILY);
        assertThat(response.targetCount()).isEqualTo(2);
        assertThat(response.categoryId()).isEqualTo(10L);
        assertThat(response.resetPolicyId()).isEqualTo(20L);
    }

    @Test
    @DisplayName("Quest 수정 시 존재하지 않는 Category 참조는 거부한다")
    void patchRejectsUnknownCategoryReference() {
        Quest quest = existingDailyQuest();
        when(questRepository.findByQuestId(30L)).thenReturn(Optional.of(quest));
        when(categoryRepository.findById(99L)).thenReturn(Optional.empty());
        QuestPatchRequest request = new QuestPatchRequest();
        request.setCategoryId(99L);

        assertThatThrownBy(() -> questService.patchResponse(30L, request))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("해당 Category를 찾을 수 없습니다.");

        assertThat(quest.getCategory().getCategoryId()).isEqualTo(10L);
    }

    @Test
    @DisplayName("Quest 수정 시 존재하지 않는 ResetPolicy 참조는 거부한다")
    void patchRejectsUnknownResetPolicyReference() {
        Quest quest = existingDailyQuest();
        when(questRepository.findByQuestId(30L)).thenReturn(Optional.of(quest));
        when(resetPolicyRepository.findById(99L)).thenReturn(Optional.empty());
        QuestPatchRequest request = new QuestPatchRequest();
        request.setResetPolicyId(99L);

        assertThatThrownBy(() -> questService.patchResponse(30L, request))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("해당 ResetPolicy를 찾을 수 없습니다.");

        assertThat(quest.getResetPolicy().getResetPolicyId()).isEqualTo(20L);
    }

    @Test
    @DisplayName("ONCE로 바꾸면서 ResetPolicy를 유지하는 수정은 거부하고 기존 Quest 값을 보존한다")
    void patchRejectsOnceQuestWithResetPolicyAndPreservesExistingDefinition() {
        Quest quest = existingDailyQuest();
        when(questRepository.findByQuestId(30L)).thenReturn(Optional.of(quest));
        QuestPatchRequest request = new QuestPatchRequest();
        request.setTitle("바뀌면 안 되는 제목");
        request.setRecurrenceType(RecurrenceType.ONCE);
        request.setResetPolicyId(20L);

        assertThatThrownBy(() -> questService.patchResponse(30L, request))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("ONCE Quest에는 ResetPolicy를 지정할 수 없습니다.");

        assertThat(quest.getTitle()).isEqualTo("기존 의뢰");
        assertThat(quest.getDescription()).isEqualTo("기존 설명");
        assertThat(quest.getRecurrenceType()).isEqualTo(RecurrenceType.DAILY);
        assertThat(quest.getResetPolicy().getResetPolicyId()).isEqualTo(20L);
        verify(questRepository, never()).save(any());
    }

    private void prepareActiveReferences() {
        when(categoryRepository.findById(10L)).thenReturn(Optional.of(
                Category.builder().categoryId(10L).name("게임").active(true).build()));
        when(resetPolicyRepository.findById(20L)).thenReturn(Optional.of(ResetPolicy.builder()
                .resetPolicyId(20L).name("일일 초기화").resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build()));
        when(userService.initializeLocalUser()).thenReturn(
                User.builder().userId(1L).displayName("Local User").build());
    }

    private void prepareActiveCategory() {
        when(categoryRepository.findById(10L)).thenReturn(Optional.of(
                Category.builder().categoryId(10L).name("게임").active(true).build()));
    }

    private QuestResetPolicyRequest validInlineResetPolicy() {
        QuestResetPolicyRequest request = new QuestResetPolicyRequest();
        request.setName("인라인 일일 정책");
        request.setResetType(ResetType.DAILY);
        request.setTimezone("UTC");
        return request;
    }

    private QuestRequest requestWithInlinePolicy(QuestResetPolicyRequest policy) {
        return new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, 10L, null, policy, null, 1, null);
    }

    private Quest existingDailyQuest() {
        Category category = Category.builder().categoryId(10L).name("게임").active(true).build();
        ResetPolicy policy = ResetPolicy.builder().resetPolicyId(20L).name("일일")
                .resetType(ResetType.DAILY).resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build();
        User user = User.builder().userId(1L).displayName("Local User").build();
        return Quest.create("기존 의뢰", "기존 설명", QuestType.CHECK, RecurrenceType.DAILY,
                null, Difficulty.NORMAL, 2, null, category, policy, user);
    }

    private QuestRequest requestWithCategoryAndPolicy(Long categoryId, Long resetPolicyId) {
        return new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, categoryId, resetPolicyId, null, null, 1, null);
    }
}
