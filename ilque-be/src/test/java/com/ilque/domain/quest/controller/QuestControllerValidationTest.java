package com.ilque.domain.quest.controller;

import com.ilque.domain.quest.service.QuestService;
import com.ilque.domain.quest.dto.QuestResponse;
import com.ilque.domain.quest.entity.Difficulty;
import com.ilque.domain.quest.entity.QuestType;
import com.ilque.domain.quest.entity.RecurrenceType;
import com.ilque.global.error.BadRequestException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(QuestController.class)
class QuestControllerValidationTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private QuestService questService;

    @Test
    @DisplayName("공백 제목 요청은 VALIDATION_ERROR Envelope로 거부한다")
    void createRejectsBlankTitleWithValidationEnvelope() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "   ",
                                  "questType": "CHECK",
                                  "recurrenceType": "ONCE",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.message").value("입력 값이 유효하지 않습니다."))
                .andExpect(jsonPath("$.error.details[0].field").value("title"))
                .andExpect(jsonPath("$.timestamp").isString());

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("100자를 초과한 제목 요청은 VALIDATION_ERROR로 거부한다")
    void createRejectsTitleLongerThanOneHundredCharacters() throws Exception {
        String title = "x".repeat(101);

        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "%s",
                                  "questType": "CHECK",
                                  "recurrenceType": "ONCE",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "targetCount": 1
                                }
                                """.formatted(title)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("title"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("필수 Quest 생성 필드가 누락되면 누락 필드를 담은 VALIDATION_ERROR를 반환한다")
    void createRejectsMissingRequiredFields() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details.length()").value(5))
                .andExpect(jsonPath("$.error.details[0].field").value("categoryId"))
                .andExpect(jsonPath("$.error.details[1].field").value("difficulty"))
                .andExpect(jsonPath("$.error.details[2].field").value("questType"))
                .andExpect(jsonPath("$.error.details[3].field").value("recurrenceType"))
                .andExpect(jsonPath("$.error.details[4].field").value("title"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("1000자를 초과한 설명은 VALIDATION_ERROR로 거부한다")
    void createRejectsDescriptionLongerThanOneThousandCharacters() throws Exception {
        String description = "x".repeat(1001);

        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "의뢰",
                                  "description": "%s",
                                  "questType": "CHECK",
                                  "recurrenceType": "ONCE",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "targetCount": 1
                                }
                                """.formatted(description)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("description"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("Quest에 포함된 ResetPolicy 이름이 공백이면 필드 검증 오류를 반환한다")
    void createRejectsBlankNestedResetPolicyName() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "의뢰",
                                  "questType": "CHECK",
                                  "recurrenceType": "DAILY",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "resetPolicy": {
                                    "name": "   ",
                                    "resetType": "DAILY",
                                    "timezone": "UTC"
                                  },
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("resetPolicy.name"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("인라인 ResetPolicy의 필수 필드가 누락되면 필드별 검증 오류를 반환한다")
    void createRejectsMissingNestedResetPolicyFields() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "의뢰",
                                  "questType": "CHECK",
                                  "recurrenceType": "DAILY",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "resetPolicy": {},
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details.length()").value(3))
                .andExpect(jsonPath("$.error.details[0].field").value("resetPolicy.name"))
                .andExpect(jsonPath("$.error.details[1].field").value("resetPolicy.resetType"))
                .andExpect(jsonPath("$.error.details[2].field").value("resetPolicy.timezone"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("잘못된 ResetPolicy timezone은 필드 검증 오류로 거부한다")
    void createRejectsInvalidNestedResetPolicyTimezone() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "의뢰",
                                  "questType": "CHECK",
                                  "recurrenceType": "DAILY",
                                  "difficulty": "NORMAL",
                                  "categoryId": 1,
                                  "resetPolicy": {
                                    "name": "정책",
                                    "resetType": "DAILY",
                                    "timezone": "Not/A_Real_Zone"
                                  },
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("resetPolicy.timezone"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("유효한 Quest 생성 요청은 성공 데이터와 공통 Envelope를 반환한다")
    void createReturnsSuccessEnvelope() throws Exception {
        when(questService.createResponse(any())).thenReturn(new QuestResponse(
                42L, "일일 의뢰", null, QuestType.CHECK, RecurrenceType.ONCE,
                Difficulty.NORMAL, 7L, null, java.util.Set.of(), 1, null,
                20, 1, true));

        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "일일 의뢰",
                                  "questType": "CHECK",
                                  "recurrenceType": "ONCE",
                                  "difficulty": "NORMAL",
                                  "categoryId": 7,
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.questId").value(42))
                .andExpect(jsonPath("$.data.title").value("일일 의뢰"))
                .andExpect(jsonPath("$.error").doesNotExist())
                .andExpect(jsonPath("$.timestamp").isString());

        verify(questService).createResponse(any());
    }

    @Test
    @DisplayName("잘못된 enum 입력은 BAD_REQUEST 공통 오류 Envelope를 반환한다")
    void createReturnsBadRequestEnvelopeForInvalidEnum() throws Exception {
        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "의뢰",
                                  "questType": "INVALID",
                                  "recurrenceType": "ONCE",
                                  "difficulty": "NORMAL",
                                  "categoryId": 7,
                                  "targetCount": 1
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.error.details").doesNotExist())
                .andExpect(jsonPath("$.timestamp").isString());

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("Quest 수정 제목이 100자를 초과하면 Service 호출 전에 거부한다")
    void patchRejectsTitleLongerThanOneHundredCharacters() throws Exception {
        String title = "x".repeat(101);

        mockMvc.perform(patch("/api/quests/42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"%s\"}".formatted(title)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("title"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("Quest 수정 설명이 1000자를 초과하면 Service 호출 전에 거부한다")
    void patchRejectsDescriptionLongerThanOneThousandCharacters() throws Exception {
        String description = "x".repeat(1001);

        mockMvc.perform(patch("/api/quests/42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"%s\"}".formatted(description)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.error.details[0].field").value("description"));

        verifyNoInteractions(questService);
    }

    @Test
    @DisplayName("Quest 수정 비즈니스 오류는 BAD_REQUEST 공통 Envelope로 반환한다")
    void patchReturnsBadRequestEnvelopeForBusinessFailure() throws Exception {
        when(questService.patchResponse(eq(42L), any()))
                .thenThrow(new BadRequestException("비활성 Category는 Quest에 사용할 수 없습니다."));

        mockMvc.perform(patch("/api/quests/42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"categoryId\":99}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.error.message").value("비활성 Category는 Quest에 사용할 수 없습니다."))
                .andExpect(jsonPath("$.error.details").doesNotExist())
                .andExpect(jsonPath("$.timestamp").isString());

        verify(questService).patchResponse(eq(42L), any());
    }

    @Test
    @DisplayName("ONCE Quest에 ResetPolicy를 지정한 수정 요청은 BAD_REQUEST Envelope를 반환한다")
    void patchReturnsBadRequestEnvelopeForResetPolicyOnOnceQuest() throws Exception {
        when(questService.patchResponse(eq(42L), any()))
                .thenThrow(new BadRequestException("ONCE Quest에는 ResetPolicy를 지정할 수 없습니다."));

        mockMvc.perform(patch("/api/quests/42")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"바뀌면 안 되는 제목","recurrenceType":"ONCE","resetPolicyId":20}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.error.message").value("ONCE Quest에는 ResetPolicy를 지정할 수 없습니다."))
                .andExpect(jsonPath("$.error.details").doesNotExist())
                .andExpect(jsonPath("$.timestamp").isString());

        verify(questService).patchResponse(eq(42L), any());
    }
}
