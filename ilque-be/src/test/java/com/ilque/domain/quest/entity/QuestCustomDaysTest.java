package com.ilque.domain.quest.entity;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.user.entity.User;
import com.ilque.global.error.BadRequestException;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QuestCustomDaysTest {

    @Test
    void rejectsEmptyImmutableSetWithDomainValidationError() {
        assertThatThrownBy(() -> createQuest(Set.of()))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("CUSTOM Quest는 customDays가 하나 이상 필요합니다.");
    }

    @Test
    void rejectsSetContainingNullWithDomainValidationError() {
        Set<DayOfWeek> days = new HashSet<>();
        days.add(DayOfWeek.MONDAY);
        days.add(null);

        assertThatThrownBy(() -> createQuest(days))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("customDays에 null 요소를 포함할 수 없습니다.");
    }

    @Test
    void copiesAndPreservesValidWeekdays() {
        Set<DayOfWeek> days = new HashSet<>(Set.of(DayOfWeek.MONDAY, DayOfWeek.FRIDAY));

        Quest quest = createQuest(days);
        days.clear();
        days.add(DayOfWeek.TUESDAY);

        assertThat(quest.getCustomDays()).containsExactlyInAnyOrder(DayOfWeek.MONDAY, DayOfWeek.FRIDAY);
    }

    private Quest createQuest(Set<DayOfWeek> days) {
        Category category = Category.builder().categoryId(1L).name("게임").active(true).build();
        ResetPolicy resetPolicy = ResetPolicy.builder().resetPolicyId(2L).name("매일")
                .resetType(ResetType.DAILY).resetTime(LocalTime.MIDNIGHT).timezone("UTC").active(true).build();
        User user = User.builder().userId(3L).displayName("Local User").build();

        return Quest.create("CUSTOM 의뢰", null, QuestType.CHECK, RecurrenceType.CUSTOM, days,
                Difficulty.NORMAL, 1, null, category, resetPolicy, user);
    }
}
