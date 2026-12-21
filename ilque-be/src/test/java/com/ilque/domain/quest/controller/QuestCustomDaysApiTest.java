package com.ilque.domain.quest.controller;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.category.repository.CategoryRepository;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.resetpolicy.repository.ResetPolicyRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalTime;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuestCustomDaysApiTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private CategoryRepository categoryRepository;
    @Autowired private ResetPolicyRepository resetPolicyRepository;
    @Autowired private QuestRepository questRepository;

    @Test
    void rejectsEmptyCustomDaysInRealApiRequestWithBadRequestEnvelope() throws Exception {
        Category category = categoryRepository.save(Category.builder()
                .name("CUSTOM API 테스트 분류").active(true).build());
        ResetPolicy resetPolicy = resetPolicyRepository.save(ResetPolicy.builder()
                .name("CUSTOM API 테스트 정책").resetType(ResetType.DAILY)
                .resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build());
        long questsBefore = questRepository.count();

        mockMvc.perform(post("/api/quests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "요일 없는 Quest",
                                  "questType": "CHECK",
                                  "recurrenceType": "CUSTOM",
                                  "difficulty": "NORMAL",
                                  "categoryId": %d,
                                  "resetPolicyId": %d,
                                  "customDays": [],
                                  "targetCount": 1
                                }
                                """.formatted(category.getCategoryId(), resetPolicy.getResetPolicyId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.error.code").value("BAD_REQUEST"))
                .andExpect(jsonPath("$.error.message").value("CUSTOM Quest는 customDays가 하나 이상 필요합니다."))
                .andExpect(jsonPath("$.error.details").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.timestamp").isString());

        org.assertj.core.api.Assertions.assertThat(questRepository.count()).isEqualTo(questsBefore);
    }
}
