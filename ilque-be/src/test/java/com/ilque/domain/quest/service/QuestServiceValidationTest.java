package com.ilque.domain.quest.service;

import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.execution.repository.QuestExecutionRepository;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.resetpolicy.repository.ResetPolicyRepository;
import com.ilque.domain.user.service.UserService;
import com.ilque.global.error.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verifyNoInteractions;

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
}
