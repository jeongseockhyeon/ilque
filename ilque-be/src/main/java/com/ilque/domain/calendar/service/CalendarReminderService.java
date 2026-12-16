package com.ilque.domain.calendar.service;

import com.ilque.domain.calendar.dto.CalendarEventResponse;
import com.ilque.domain.calendar.entity.CalendarEvent;
import com.ilque.domain.calendar.repository.CalendarEventRepository;
import com.ilque.domain.user.entity.User;
import com.ilque.domain.user.service.UserService;
import com.ilque.global.error.BadRequestException;
import com.ilque.global.error.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CalendarReminderService {

    private final CalendarEventRepository repository;
    private final UserService userService;

    public List<CalendarEventResponse> findDueReminders(Instant now) {
        if (now == null) throw new BadRequestException("현재 시각은 필수입니다.");
        Long userId = requireLocalUser().getUserId();
        return repository.findDueReminders(userId, now).stream()
                .map(CalendarEventResponse::from).toList();
    }

    @Transactional
    public CalendarEventResponse markReminderProcessed(Long id, Instant processedAt) {
        if (processedAt == null) throw new BadRequestException("처리 시각은 필수입니다.");
        CalendarEvent event = repository.findByCalendarEventIdAndUser_UserId(id, requireLocalUser().getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("해당 CalendarEvent를 찾을 수 없습니다."));
        event.markReminderProcessed(processedAt);
        return CalendarEventResponse.from(event);
    }

    private User requireLocalUser() {
        return userService.findLocalUser()
                .orElseThrow(() -> new ResourceNotFoundException("Local User를 찾을 수 없습니다."));
    }
}
