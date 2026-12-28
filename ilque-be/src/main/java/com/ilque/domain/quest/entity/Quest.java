package com.ilque.domain.quest.entity;

import com.ilque.domain.category.entity.Category;
import com.ilque.domain.resetpolicy.entity.ResetPolicy;
import com.ilque.domain.resetpolicy.entity.ResetType;
import com.ilque.domain.user.entity.User;
import com.ilque.global.base.Base;
import com.ilque.global.error.BadRequestException;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.DayOfWeek;
import java.time.Instant;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(name = "quest")
public class Quest extends Base {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "quest_id", columnDefinition = "INTEGER")
    private Long questId;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private QuestType questType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RecurrenceType recurrenceType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Difficulty difficulty;

    @ElementCollection
    @CollectionTable(
            name = "quest_custom_day",
            joinColumns = @JoinColumn(name = "quest_id"),
            uniqueConstraints = @UniqueConstraint(columnNames = {"quest_id", "day_of_week"})
    )
    @Column(name = "day_of_week", nullable = false)
    @Enumerated(EnumType.STRING)
    private Set<DayOfWeek> customDays = new HashSet<>();

    @Column
    private Integer targetCount;

    @Column
    private Integer targetTimeMinutes;

    @Column(nullable = false)
    private Integer baseExp;

    @Column(nullable = false)
    private Integer expPerMinute;

    @Column(nullable = false)
    private Integer completionBonus;

    @Column(nullable = false)
    private Boolean active = true;

    @Column
    private Instant lastProcessedResetAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reset_policy_id")
    private ResetPolicy resetPolicy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private Quest(
            String title,
            String description,
            QuestType questType,
            RecurrenceType recurrenceType,
            Set<DayOfWeek> customDays,
            Difficulty difficulty,
            Integer targetCount,
            Integer targetTimeMinutes,
            Category category,
            ResetPolicy resetPolicy,
            User user
    ) {
        this.title = normalizeTitle(title);
        this.description = normalizeDescription(description);
        this.questType = questType;
        this.recurrenceType = recurrenceType;
        this.customDays = copyDays(customDays);
        this.difficulty = requireDifficulty(difficulty);
        this.targetCount = targetCount;
        this.targetTimeMinutes = targetTimeMinutes;
        this.baseExp = difficulty.getBaseExp();
        this.expPerMinute = difficulty.getExpPerMinute();
        this.completionBonus = difficulty.getCompletionBonus();
        this.active = true;
        this.category = category;
        this.resetPolicy = resetPolicy;
        this.user = user;
        validateState();
    }

    public static Quest create(
            String title,
            String description,
            QuestType questType,
            RecurrenceType recurrenceType,
            Set<DayOfWeek> customDays,
            Integer targetCount,
            Integer targetTimeMinutes,
            Category category,
            ResetPolicy resetPolicy,
            User user
    ) {
        return new Quest(title, description, questType, recurrenceType, customDays,
                Difficulty.NORMAL, targetCount, targetTimeMinutes, category, resetPolicy, user);
    }

    public static Quest create(
            String title,
            String description,
            QuestType questType,
            RecurrenceType recurrenceType,
            Set<DayOfWeek> customDays,
            Difficulty difficulty,
            Integer targetCount,
            Integer targetTimeMinutes,
            Category category,
            ResetPolicy resetPolicy,
            User user
    ) {
        return new Quest(title, description, questType, recurrenceType, customDays,
                requireDifficulty(difficulty), targetCount, targetTimeMinutes, category, resetPolicy, user);
    }

    public Set<DayOfWeek> getCustomDays() {
        return Collections.unmodifiableSet(customDays);
    }

    public void updateDefinition(
            String title,
            String description,
            QuestType questType,
            RecurrenceType recurrenceType,
            Set<DayOfWeek> customDays,
            Difficulty difficulty,
            Integer targetCount,
            Integer targetTimeMinutes,
            Category category,
            ResetPolicy resetPolicy
    ) {
        String normalizedTitle = normalizeTitle(title);
        String normalizedDescription = normalizeDescription(description);
        Set<DayOfWeek> copiedDays = copyDays(customDays);
        Difficulty requiredDifficulty = requireDifficulty(difficulty);
        validateState(normalizedTitle, normalizedDescription, questType, recurrenceType,
                copiedDays, requiredDifficulty, targetCount, targetTimeMinutes, resetPolicy, this.user);

        this.title = normalizedTitle;
        this.description = normalizedDescription;
        this.questType = questType;
        this.recurrenceType = recurrenceType;
        this.difficulty = requiredDifficulty;
        this.baseExp = requiredDifficulty.getBaseExp();
        this.expPerMinute = requiredDifficulty.getExpPerMinute();
        this.completionBonus = requiredDifficulty.getCompletionBonus();
        this.targetCount = targetCount;
        this.targetTimeMinutes = targetTimeMinutes;
        this.category = category;
        this.resetPolicy = resetPolicy;

        this.customDays.clear();
        this.customDays.addAll(copiedDays);
    }

    public void activate() {
        this.active = true;
    }

    public void deactivate() {
        this.active = false;
    }

    public void markResetProcessed(Instant processedAt) {
        if (processedAt == null) {
            throw new BadRequestException("processedAt은 필수입니다.");
        }
        this.lastProcessedResetAt = processedAt;
    }

    public void validatePolicyCombination() {
        validatePolicyCombination(recurrenceType, resetPolicy);
    }

    private static void validatePolicyCombination(RecurrenceType recurrenceType, ResetPolicy resetPolicy) {
        if (recurrenceType == null) {
            throw new BadRequestException("recurrenceType은 필수입니다.");
        }
        if (recurrenceType == RecurrenceType.ONCE) {
            if (resetPolicy != null) {
                throw new BadRequestException("ONCE Quest의 resetPolicy는 null이어야 합니다.");
            }
            return;
        }
        if (resetPolicy == null) {
            throw new BadRequestException("반복 Quest는 resetPolicy가 필요합니다.");
        }
        ResetType expectedType = switch (recurrenceType) {
            case DAILY, CUSTOM -> ResetType.DAILY;
            case WEEKLY -> ResetType.WEEKLY;
            case ONCE -> throw new IllegalStateException("ONCE는 위에서 처리됩니다.");
        };
        if (resetPolicy.getResetType() != expectedType) {
            throw new BadRequestException("Quest의 recurrenceType과 ResetPolicy 조합이 올바르지 않습니다.");
        }
    }

    @PrePersist
    @PreUpdate
    private void validateBeforePersist() {
        validateState();
    }

    private void validateState() {
        validateState(title, description, questType, recurrenceType, customDays, difficulty,
                targetCount, targetTimeMinutes, resetPolicy, user);
    }

    private static void validateState(
            String title,
            String description,
            QuestType questType,
            RecurrenceType recurrenceType,
            Set<DayOfWeek> customDays,
            Difficulty difficulty,
            Integer targetCount,
            Integer targetTimeMinutes,
            ResetPolicy resetPolicy,
            User user
    ) {
        validateNormalizedTitle(title);
        validateNormalizedDescription(description);

        if (user == null) {
            throw new BadRequestException("user는 필수입니다.");
        }
        if (questType == null) {
            throw new BadRequestException("questType은 필수입니다.");
        }
        if (recurrenceType == null) {
            throw new BadRequestException("recurrenceType은 필수입니다.");
        }
        if (difficulty == null) {
            throw new BadRequestException("difficulty는 필수입니다.");
        }

        switch (questType) {
            case CHECK -> {
                requirePositive(targetCount, "CHECK targetCount");
                if (targetTimeMinutes != null) {
                    throw new BadRequestException("CHECK Quest의 targetTimeMinutes는 null이어야 합니다.");
                }
            }
            case TIME_BASED -> {
                requirePositive(targetTimeMinutes, "TIME_BASED targetTimeMinutes");
                if (targetCount != null) {
                    throw new BadRequestException("TIME_BASED Quest의 targetCount는 null이어야 합니다.");
                }
            }
        }

        if (recurrenceType == RecurrenceType.CUSTOM) {
            if (customDays == null || customDays.isEmpty()) {
                throw new BadRequestException("CUSTOM Quest는 customDays가 하나 이상 필요합니다.");
            }
        } else if (customDays != null && !customDays.isEmpty()) {
            throw new BadRequestException("CUSTOM이 아닌 Quest에서는 customDays를 사용할 수 없습니다.");
        }

        validatePolicyCombination(recurrenceType, resetPolicy);
    }

    private static Set<DayOfWeek> copyDays(Set<DayOfWeek> days) {
        if (days == null) {
            return new HashSet<>();
        }

        Set<DayOfWeek> copiedDays = new HashSet<>();
        for (DayOfWeek day : days) {
            if (day == null) {
                throw new BadRequestException("customDays에 null 요소를 포함할 수 없습니다.");
            }
            copiedDays.add(day);
        }
        return copiedDays;
    }

    private static Difficulty requireDifficulty(Difficulty difficulty) {
        if (difficulty == null) {
            throw new BadRequestException("difficulty는 null일 수 없습니다.");
        }
        return difficulty;
    }

    private static String normalizeTitle(String title) {
        validateNormalizedTitle(title);
        return title;
    }

    private static void validateNormalizedTitle(String title) {
        if (title == null || title.isBlank()) {
            throw new BadRequestException("title은 필수이며 공백일 수 없습니다.");
        }
        if (!title.equals(title.trim())) {
            throw new BadRequestException("title 앞뒤 공백은 허용되지 않습니다.");
        }
        if (title.length() > 100) {
            throw new BadRequestException("title은 100자 이하여야 합니다.");
        }
    }

    private static String normalizeDescription(String description) {
        if (description == null) {
            return null;
        }
        if (description.trim().isEmpty()) return null;
        validateNormalizedDescription(description);
        return description;
    }

    private static void validateNormalizedDescription(String description) {
        if (description == null) return;
        if (!description.equals(description.trim())) {
            throw new BadRequestException("description 앞뒤 공백은 허용되지 않습니다.");
        }
        if (description.length() > 1000) {
            throw new BadRequestException("description은 1,000자 이하여야 합니다.");
        }
    }

    private static void requirePositive(Integer value, String fieldName) {
        if (value == null || value < 1) {
            throw new BadRequestException(fieldName + "은 1 이상이어야 합니다.");
        }
    }

}
