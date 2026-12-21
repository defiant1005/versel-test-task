<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, useTemplateRef } from "vue";
import { ChevronLeft, ChevronRight, X } from "@lucide/vue";
import { localDateKey } from "@/shared/lib/date";

defineOptions({ name: "UiDatePicker", inheritAttrs: false });

const attrs = useAttrs();
const props = defineProps<{ date: string; today: string }>();
const emit = defineEmits<{ select: [date: string] }>();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");
const cursor = ref(new Date());
const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const fullDate = new Intl.DateTimeFormat("ru-RU", { dateStyle: "full" });
const monthTitle = computed(() => {
    const month = cursor.value.toLocaleString("ru-RU", { month: "long" });
    return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${cursor.value.getFullYear()}`;
});

const days = computed(() => {
    const first = new Date(cursor.value);
    first.setDate(1);
    const offset = (first.getDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, index) => {
        const date = new Date(first);
        date.setDate(1 - offset + index);
        return {
            key: localDateKey(date),
            label: fullDate.format(date),
            number: date.getDate(),
            outside: date.getMonth() !== first.getMonth(),
        };
    });
});

function focusDay() {
    dialog.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus();
}

function open() {
    cursor.value = new Date(`${props.date}T12:00`);
    nextTick(() => {
        dialog.value?.showModal();
        focusDay();
    });
}

function changeMonth(offset: number) {
    const last = new Date(cursor.value);
    last.setMonth(last.getMonth() + offset + 1, 0);
    last.setDate(Math.min(cursor.value.getDate(), last.getDate()));
    cursor.value = last;
}

function moveDay(offset: number) {
    const next = new Date(cursor.value);
    next.setDate(next.getDate() + offset);
    cursor.value = next;
    nextTick(focusDay);
}

function select(date: string) {
    dialog.value?.close();
    emit("select", date);
}
</script>

<template>
    <button
        v-bind="attrs"
        type="button"
        class="date-trigger"
        aria-haspopup="dialog"
        @click="open"
    >
        <slot />
    </button>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-label="Выбор даты"
            @click.self="dialog?.close()"
        >
            <div class="calendar">
                <div class="toolbar">
                    <h2 aria-live="polite">{{ monthTitle }}</h2>
                    <button
                        type="button"
                        aria-label="Предыдущий месяц"
                        @click="changeMonth(-1)"
                    >
                        <ChevronLeft :size="19" />
                    </button>
                    <button
                        type="button"
                        aria-label="Следующий месяц"
                        @click="changeMonth(1)"
                    >
                        <ChevronRight :size="19" />
                    </button>
                    <button
                        type="button"
                        aria-label="Закрыть"
                        @click="dialog?.close()"
                    >
                        <X :size="19" />
                    </button>
                </div>
                <div
                    class="days"
                    @keydown.left.prevent="moveDay(-1)"
                    @keydown.right.prevent="moveDay(1)"
                    @keydown.up.prevent="moveDay(-7)"
                    @keydown.down.prevent="moveDay(7)"
                >
                    <span
                        v-for="name in weekdays"
                        :key="name"
                        aria-hidden="true"
                    >
                        {{ name }}
                    </span>
                    <button
                        v-for="day in days"
                        :key="day.key"
                        type="button"
                        :class="{ outside: day.outside }"
                        :aria-label="day.label"
                        :aria-current="day.key === today ? 'date' : undefined"
                        :aria-pressed="day.key === date"
                        :tabindex="day.key === localDateKey(cursor) ? 0 : -1"
                        @click="select(day.key)"
                    >
                        {{ day.number }}
                    </button>
                </div>
                <button type="button" class="today" @click="select(today)">
                    Сегодня
                </button>
            </div>
        </dialog>
    </Teleport>
</template>

<style scoped lang="scss">
dialog {
    width: min(348px, calc(100vw - 24px));
    padding: 0;
    margin: auto;
    color: var(--text);
    background: white;
    border: 0;
    border-radius: 20px;
    box-shadow: 0 16px 64px rgb(26 18 61 / 18%);

    &::backdrop {
        background: rgb(26 21 52 / 32%);
    }
}

.calendar {
    padding: 20px;
    font-size: 14px;
    font-weight: 600;

    button {
        display: grid;
        place-items: center;
        height: 36px;
        border-radius: 10px;

        &:focus-visible {
            outline: 2px solid var(--accent);
            outline-offset: 1px;
        }
    }
}

.toolbar {
    display: flex;
    align-items: center;
    margin-bottom: 12px;

    button {
        width: 34px;
    }
}

h2 {
    margin: 0 auto 0 4px;
    font-size: 17px;
    font-weight: 750;
}

.days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 4px;

    span {
        padding-block: 6px;
        font-size: 12px;
        color: var(--muted);
        text-align: center;
    }

    [aria-current] {
        color: var(--accent);
        box-shadow: inset 0 0 0 1px var(--accent);
    }
}

.outside {
    font-weight: 500;
    color: var(--muted);
}

.calendar button:hover,
.today {
    color: var(--accent);
    background: var(--tint);
}

.calendar button[aria-pressed="true"],
.calendar .today:hover {
    color: white;
    background: var(--accent);
}

.today {
    width: 100%;
    margin-top: 16px;
}
</style>
