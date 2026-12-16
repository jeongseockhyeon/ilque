package com.ilque.domain.calendar.service;

import com.ilque.domain.calendar.repository.CalendarEventRepository;
import com.ilque.domain.user.entity.User;
import com.ilque.domain.user.service.UserService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class CalendarReminderServiceTest {

    @Mock private CalendarEventRepository repository;
    @Mock private UserService userService;

    @Test
    void findsOnlyUnprocessedDueRemindersForLocalUserAtProvidedInstant() {
        Instant now = Instant.parse("2026-12-16T12:00:00Z");
        given(userService.findLocalUser()).willReturn(Optional.of(User.builder().userId(7L).build()));
        given(repository.findDueReminders(7L, now)).willReturn(List.of());

        List<?> result = new CalendarReminderService(repository, userService).findDueReminders(now);

        assertThat(result).isEmpty();
        verify(repository).findDueReminders(7L, now);
    }
}
