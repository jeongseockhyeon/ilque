package com.ilque.domain.execution.dto;

import com.ilque.domain.execution.entity.QuestExecution;
import org.springframework.data.domain.Page;

import java.util.List;

public record QuestExecutionHistoryResponse(
        List<QuestExecutionResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last,
        boolean hasNext
) {
    public static QuestExecutionHistoryResponse from(Page<QuestExecution> executions) {
        return new QuestExecutionHistoryResponse(
                executions.getContent().stream()
                        .map(QuestExecutionResponse::from)
                        .toList(),
                executions.getNumber(),
                executions.getSize(),
                executions.getTotalElements(),
                executions.getTotalPages(),
                executions.isFirst(),
                executions.isLast(),
                executions.hasNext());
    }
}
