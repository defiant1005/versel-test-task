<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import {
    CalendarDays,
    Check,
    ChevronDown,
    LoaderCircle,
    Plus,
    X,
} from "@lucide/vue";
import {
    CLOSING,
    MIN_DURATION,
    OPENING,
    type BookingTime,
    type BookingDraft,
    type Interval,
} from "@/entities/booking";
import { formatTime, fullDate, toMinutes } from "@/shared/lib/date";
import { UiDatePicker } from "@/shared/ui";

defineOptions({ name: "BookingForm" });

const props = defineProps<{
    draft: BookingDraft;
    today: string;
    free: Interval[];
    editing: boolean;
    loading: boolean;
    saving: boolean;
    error: string;
    invalid: boolean;
}>();
const title = defineModel<string>("title", { required: true });
const emit = defineEmits<{
    date: [value: string];
    time: [time: Partial<BookingTime>];
    submit: [];
    cancel: [];
}>();

const titleInput = useTemplateRef<HTMLInputElement>("titleInput");
const durations = [
    { label: "30 мин", minutes: 30 },
    { label: "1 ч", minutes: 60 },
    { label: "1 ч 30 мин", minutes: 90 },
    { label: "2 ч", minutes: 120 },
];
const startMinutes = computed(() => toMinutes(props.draft.start));
const duration = computed(
    () => toMinutes(props.draft.end) - startMinutes.value
);

const noSlots = computed(() => !props.free.length && !props.loading);
const earliestStart = computed(() => props.free[0]?.start ?? OPENING);
const availableUntil = computed(() => {
    const start = startMinutes.value;
    const interval = props.free.find(
        (slot) => start >= slot.start && start < slot.end
    );
    return interval?.end;
});

const submitLabel = computed(() => {
    if (props.saving) {
        return "Сохраняем…";
    }
    return props.editing ? "Сохранить изменения" : "Забронировать";
});

function changeStart(event: Event) {
    const start = (event.target as HTMLInputElement).value;
    emit("time", { start });
}

function changeEnd(event: Event) {
    const end = (event.target as HTMLInputElement).value;
    emit("time", { end });
}

function canFitDuration(minutes: number) {
    const end = availableUntil.value;
    return end !== undefined && startMinutes.value + minutes <= end;
}

function setDuration(minutes: number) {
    emit("time", { end: formatTime(startMinutes.value + minutes) });
}

function focus() {
    titleInput.value?.focus({ preventScroll: true });
    titleInput.value?.scrollIntoView({ block: "nearest", behavior: "instant" });
}

defineExpose({ focus });
</script>

<template>
    <form
        :aria-busy="saving"
        aria-labelledby="form-heading"
        novalidate
        @submit.prevent="emit('submit')"
    >
        <div class="form-header">
            <h2 id="form-heading">
                {{ editing ? "Изменить бронь" : "Новая бронь" }}
            </h2>
            <button
                v-if="editing"
                class="icon-button"
                type="button"
                aria-label="Отменить редактирование"
                @click="emit('cancel')"
            >
                <X :size="18" />
            </button>
        </div>

        <label class="field">
            <span>Название встречи <small>необязательно</small></span>
            <input
                ref="titleInput"
                v-model="title"
                placeholder="Например, планёрка"
                maxlength="120"
                type="text"
                autocomplete="off"
            />
        </label>

        <div class="field">
            <span id="date-label">Дата</span>
            <UiDatePicker
                class="date-input"
                aria-labelledby="date-label selected-day"
                :date="draft.date"
                :today="today"
                @select="emit('date', $event)"
            >
                <CalendarDays :size="18" />
                <span id="selected-day">{{ fullDate(draft.date) }}</span>
                <ChevronDown :size="16" />
            </UiDatePicker>
        </div>

        <div class="time-fields">
            <label class="field">
                <span>Начало</span>
                <input
                    type="time"
                    required
                    :value="draft.start"
                    :min="formatTime(earliestStart)"
                    :max="formatTime(CLOSING - MIN_DURATION)"
                    :disabled="noSlots || loading"
                    :aria-invalid="invalid"
                    aria-describedby="validation"
                    @input="changeStart"
                />
            </label>
            <label class="field">
                <span>Окончание</span>
                <input
                    type="time"
                    required
                    :value="draft.end"
                    :min="formatTime(earliestStart + MIN_DURATION)"
                    :max="formatTime(CLOSING)"
                    :disabled="noSlots || loading"
                    :aria-invalid="invalid"
                    aria-describedby="validation"
                    @input="changeEnd"
                />
            </label>
        </div>

        <div role="group" aria-label="Длительность" class="presets">
            <button
                v-for="item in durations"
                :key="item.minutes"
                type="button"
                :aria-pressed="duration === item.minutes"
                :disabled="!canFitDuration(item.minutes)"
                @click="setDuration(item.minutes)"
            >
                {{ item.label }}
            </button>
        </div>

        <div id="validation" aria-live="polite">
            <p v-if="error" class="notice" :class="{ neutral: noSlots }">
                {{ error }}
            </p>
        </div>

        <button
            class="primary"
            :disabled="loading || invalid || saving || noSlots"
            type="submit"
        >
            <LoaderCircle v-if="saving" :size="19" class="spin" />
            <Check v-else-if="editing" :size="19" />
            <Plus v-else :size="20" />
            {{ submitLabel }}
        </button>

        <button
            v-if="editing"
            type="button"
            class="cancel"
            @click="emit('cancel')"
        >
            Отменить
        </button>
    </form>
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

form {
    padding: 21px 24px 24px;
    border-top: 1px solid var(--border);
}

.form-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 18px;

    .icon-button {
        margin: -5px;
    }
}

.field {
    display: grid;
    gap: 7px;
    min-width: 0;
    font-size: 13px;
    font-weight: 650;
    color: #454759;

    small {
        margin-left: 4px;
        font-size: 12px;
        font-weight: 500;
        color: var(--muted);
    }
}

.field + .field,
.time-fields {
    margin-top: 16px;
}

input,
:deep(.date-input) {
    width: 100%;
    min-width: 0;
    height: 45px;
    padding-inline: 13px;
    font: inherit;
    font-size: 14px;
    font-weight: 590;
    color: var(--text);
    outline-offset: 0;
    background: white;
    border: 1px solid #dcdde7;
    border-radius: 10px;
    transition:
        border-color 0.15s,
        box-shadow 0.15s;
}

input {
    &::placeholder {
        font-weight: 500;
        color: #7f8294;
    }

    &:disabled {
        background: var(--background);
    }

    &[type="time"] {
        font-size: 15px;
        font-variant-numeric: tabular-nums;
    }

    &::-webkit-calendar-picker-indicator {
        cursor: pointer;
        opacity: 0.58;
    }
}

input:enabled:hover,
:deep(.date-input:hover) {
    border-color: #b7adf0;
}

input:focus,
:deep(.date-input:focus-visible) {
    outline: 0;
    border-color: var(--accent);
    box-shadow: 0 0 0 3px var(--tint);
}

:deep(.date-input) {
    display: flex;
    gap: 10px;
    align-items: center;
    text-align: left;
}

:deep(.date-input svg) {
    color: var(--muted);
}

:deep(.date-input span) {
    flex: 1;
}

.time-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;

    .field {
        margin-top: 0;
    }
}

.presets {
    display: grid;
    grid-template-columns: 1fr 0.8fr 1.36fr 0.8fr;
    gap: 7px;
    margin-top: 12px;

    button {
        min-height: 34px;
        font-size: 12px;
        font-weight: 700;
        color: #53576b;
        background: #f4f5f9;
        border-radius: 9px;

        &[aria-pressed="true"],
        &:hover:enabled {
            color: var(--accent);
            background: var(--tint);
            box-shadow: inset 0 0 0 1px #cec2ff;
        }

        &:disabled {
            opacity: 0.5;
        }
    }
}

.primary {
    width: 100%;
    margin-top: 22px;
}

.cancel {
    width: 100%;
    padding: 5px;
    margin-top: 12px;
    font-size: 14px;
    font-weight: 650;
    color: var(--muted);

    &:hover {
        color: var(--accent);
    }
}

.notice {
    margin-top: 14px;
}

@media (width <= screen.$mobile) {
    form {
        padding: 19px 16px;
    }

    input,
    input[type="time"] {
        font-size: 16px;
    }
}
</style>
