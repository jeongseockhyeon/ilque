package com.ilque.domain.today.service;

import com.ilque.domain.execution.dto.QuestExecutionResponse;
import com.ilque.domain.execution.entity.QuestExecution;
import com.ilque.domain.execution.service.ExecutionService;
import com.ilque.domain.quest.entity.Quest;
import com.ilque.domain.quest.repository.QuestRepository;
import com.ilque.domain.today.dto.TodayQuestWarning;
import com.ilque.domain.today.dto.TodayResponse;
import com.ilque.global.error.BadRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TodayService {

    private final QuestRepository questRepository;
    private final ExecutionService executionService;

    @Transactional
    public TodayResponse findToday(Instant now) {
        List<QuestExecutionResponse> executions = new ArrayList<>();
        List<TodayQuestWarning> warnings = new ArrayList<>();
        List<Quest> quests = questRepository.findAllByActiveTrue().stream()
                .sorted(Comparator.comparing(Quest::getQuestId))
                .toList();

        for (Quest quest : quests) {
            try {
                quest.validatePolicyCombination();
            } catch (BadRequestException ex) {
                warnings.add(new TodayQuestWarning(quest.getQuestId(), quest.getTitle(), ex.getMessage()));
                continue;
            }

            QuestExecution execution = executionService.ensureCurrentExecution(quest, now);
            if (execution != null) {
                executions.add(QuestExecutionResponse.from(execution));
            }
        }
        return new TodayResponse(executions, warnings);
    }
}
