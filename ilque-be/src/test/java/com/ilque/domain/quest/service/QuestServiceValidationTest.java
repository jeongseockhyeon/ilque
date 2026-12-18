package com.ilque.domain.quest.service;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.quest.dto.QuestRequest;
import com.ilque.domain.quest.entity.Difficulty;
import com.ilque.domain.quest.entity.QuestType;
import com.ilque.domain.quest.entity.RecurrenceType;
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
import java.util.Optional;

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

    private QuestRequest requestWithCategoryAndPolicy(Long categoryId, Long resetPolicyId) {
        return new QuestRequest("의뢰", null, QuestType.CHECK, RecurrenceType.DAILY,
                Difficulty.NORMAL, categoryId, resetPolicyId, null, null, 1, null);
    }
}
