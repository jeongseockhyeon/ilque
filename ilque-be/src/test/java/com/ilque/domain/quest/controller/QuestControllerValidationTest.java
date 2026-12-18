package com.ilque.domain.quest.controller;

import com.ilque.domain.quest.service.QuestService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
}
