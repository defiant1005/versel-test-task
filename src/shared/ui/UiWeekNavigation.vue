<script setup lang="ts">
import { computed } from "vue";
import {
    CalendarDays,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
} from "@lucide/vue";
import { formatDay, fullDate, shiftDay } from "@/shared/lib/date";
import UiDatePicker from "./UiDatePicker.vue";

defineOptions({ name: "UiWeekNavigation" });

const props = defineProps<{ date: string; today: string }>();
const emit = defineEmits<{ select: [date: string] }>();

const month = computed(() => {
    const name = formatDay(props.date, { month: "long" });
    return (
        name.charAt(0).toUpperCase() +
        name.slice(1) +
        " " +
        props.date.slice(0, 4)
    );
});

const week = computed(() => {
    const weekday = new Date(props.date + "T12:00").getDay();
    const offset = (weekday + 6) % 7;
    return Array.from({ length: 7 }, (_, index) => {
        const key = shiftDay(props.date, index - offset);
        return {
            key,
            number: Number(key.slice(-2)),
            day: formatDay(key, { weekday: "short" }),
            label: fullDate(key),
        };
    });
});
</script>

<template>
    <nav aria-label="Выбор дня">
        <div class="week-toolbar">
            <UiDatePicker
                class="month"
                :date="date"
                :today="today"
                @select="emit('select', $event)"
            >
                <CalendarDays class="month-icon" :size="23" />
                {{ month }}
                <ChevronDown :size="17" />
            </UiDatePicker>
            <div class="controls">
                <button
                    type="button"
                    class="icon-button"
                    aria-label="Предыдущая неделя"
                    @click="emit('select', shiftDay(date, -7))"
                >
                    <ChevronLeft :size="19" />
                </button>
                <button
                    type="button"
                    class="today"
                    @click="emit('select', today)"
                >
                    Сегодня
                </button>
                <button
                    type="button"
                    class="icon-button"
                    aria-label="Следующая неделя"
                    @click="emit('select', shiftDay(date, 7))"
                >
                    <ChevronRight :size="19" />
                </button>
            </div>
        </div>
        <div class="week">
            <button
                v-for="item in week"
                :key="item.key"
                type="button"
                class="day"
                :aria-current="item.key === today ? 'date' : undefined"
                :aria-pressed="item.key === date"
                :aria-label="item.label"
                @click="emit('select', item.key)"
            >
                <span>{{ item.day }}</span>
                <strong>{{ item.number }}</strong>
            </button>
        </div>
    </nav>
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

nav {
    padding: 22px 26px 18px;
    border-bottom: 1px solid var(--border);
}

.week-toolbar,
:deep(.month),
.controls {
    display: flex;
    align-items: center;
}

.week-toolbar {
    gap: 8px;
    justify-content: space-between;
    margin-bottom: 18px;
}

:deep(.month) {
    gap: 9px;
    font-size: 21px;
    font-weight: 780;
    letter-spacing: -0.6px;
}

:deep(.month:hover),
.month-icon {
    color: var(--accent);
}

.controls {
    border: 1px solid var(--border);
    border-radius: 10px;
}

.today {
    min-height: 34px;
    padding: 0 12px;
    font-size: 13px;
    font-weight: 680;
    border-inline: 1px solid var(--border);

    &:hover {
        color: var(--accent);
        background: var(--tint);
    }
}

.week {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 7px;
}

.day {
    display: grid;
    gap: 2px;
    place-items: center;
    padding: 8px 0;
    font-size: 13px;
    font-weight: 650;
    color: var(--muted);
    text-transform: capitalize;
    border-radius: 12px;

    strong {
        font-size: 19px;
        font-weight: 740;
        line-height: 1.35;
        color: var(--text);
    }

    &:hover,
    &[aria-current] {
        color: var(--accent);
        background: var(--tint);
    }

    &[aria-current] strong {
        color: inherit;
    }

    &[aria-pressed="true"] {
        color: white;
        background: var(--accent);
        box-shadow: 0 3px 7px rgb(75 55 189 / 15%);

        strong {
            color: white;
        }
    }
}

@media (width <= screen.$mobile) {
    nav {
        padding: 16px 14px;
    }

    :deep(.month) {
        gap: 5px;
        font-size: 17px;
    }

    .month-icon {
        display: none;
    }

    .week-toolbar {
        margin-bottom: 12px;
    }

    .today {
        padding-inline: 8px;
    }

    .week {
        gap: 3px;
    }

    .day {
        font-size: 12px;
        border-radius: 9px;

        strong {
            font-size: 17px;
        }
    }
}

@media (width <= screen.$small-mobile) {
    :deep(.month) {
        font-size: 15px;
    }

    .today {
        padding-inline: 5px;
        font-size: 12px;
    }

    .controls .icon-button {
        width: 28px;
    }
}
</style>
