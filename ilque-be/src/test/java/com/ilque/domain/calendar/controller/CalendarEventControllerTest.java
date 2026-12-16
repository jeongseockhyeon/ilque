package com.ilque.domain.calendar.controller;

import com.ilque.domain.calendar.dto.CalendarEventResponse;
import com.ilque.domain.calendar.entity.CalendarEventType;
import com.ilque.domain.calendar.service.CalendarEventService;
import com.ilque.domain.calendar.service.CalendarReminderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CalendarEventController.class)
class CalendarEventControllerTest {

    @Autowired private MockMvc mockMvc;
    @MockitoBean private CalendarEventService calendarEventService;
    @MockitoBean private CalendarReminderService calendarReminderService;

    private CalendarEventResponse response() {
        return new CalendarEventResponse(3L, "게임 업데이트", null, CalendarEventType.GAME_UPDATE,
                Instant.parse("2026-12-20T01:00:00Z"), null, false, null, null, true, null, null);
    }

    @Test
    void createsEventUsingCommonResponseEnvelope() throws Exception {
        given(calendarEventService.create(any())).willReturn(response());

        mockMvc.perform(post("/api/calendar/events")
                        .contentType("application/json")
                        .content("""
                                {"title":"게임 업데이트","eventType":"GAME_UPDATE",
                                 "startAt":"2026-12-20T01:00:00Z","allDay":false}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.calendarEventId").value(3))
                .andExpect(jsonPath("$.data.eventType").value("GAME_UPDATE"));
    }

    @Test
    void patchesAndSoftDeletesEvents() throws Exception {
        given(calendarEventService.patch(eq(3L), any())).willReturn(response());
        given(calendarEventService.softDelete(3L)).willReturn(response());

        mockMvc.perform(patch("/api/calendar/events/3")
                        .contentType("application/json").content("{\"title\":\"변경된 일정\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
        mockMvc.perform(delete("/api/calendar/events/3"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.calendarEventId").value(3));
    }

    @Test
    void returnsDateRangeAndUpcomingResults() throws Exception {
        given(calendarEventService.findAllActive(any(), any())).willReturn(List.of(response()));
        given(calendarEventService.findUpcoming(any(), any())).willReturn(List.of(response()));

        mockMvc.perform(get("/api/calendar/events").param("from", "2026-12-20").param("to", "2026-12-21"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].calendarEventId").value(3));
        mockMvc.perform(get("/api/calendar/upcoming").param("from", "2026-12-20").param("to", "2026-12-21"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].title").value("게임 업데이트"));
    }

    @Test
    void exposesDueReminderLookupAndProcessing() throws Exception {
        given(calendarReminderService.findDueReminders(any())).willReturn(List.of(response()));
        given(calendarReminderService.markReminderProcessed(eq(3L), any())).willReturn(response());

        mockMvc.perform(get("/api/calendar/reminders/due").param("at", "2026-12-20T02:00:00Z"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data[0].calendarEventId").value(3));
        mockMvc.perform(post("/api/calendar/events/3/reminder/processed").param("at", "2026-12-20T02:00:00Z"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.success").value(true));
    }
}
