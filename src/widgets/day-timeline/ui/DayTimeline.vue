<script setup lang="ts">
import { computed } from "vue";
import { Pencil, Plus, Trash2 } from "@lucide/vue";
import {
    CLOSING,
    OPENING,
    freeIntervals,
    timeSlots,
    type Booking,
    type BookingTime,
} from "@/entities/booking";
import { formatTime, fullDate, toMinutes } from "@/shared/lib/date";

defineOptions({ name: "DayTimeline" });

const props = defineProps<{
    date: string;
    bookings: Booking[];
    today: string;
    now: Date;
    editingId?: string;
}>();
const emit = defineEmits<{
    edit: [booking: Booking];
    remove: [booking: Booking];
    select: [time: BookingTime];
}>();

const workday = CLOSING - OPENING;
const hours = Array.from(
    { length: workday / 60 + 1 },
    (_, index) => OPENING + index * 60
);
const current = computed(
    () => props.now.getHours() * 60 + props.now.getMinutes()
);
const isToday = computed(() => props.date === props.today);
const showClock = computed(
    () => isToday.value && current.value >= OPENING && current.value < CLOSING
);

const elapsed = computed(() => {
    if (props.date < props.today) {
        return workday;
    }
    if (props.date > props.today) {
        return 0;
    }
    return Math.min(workday, Math.max(0, current.value - OPENING));
});

const slots = computed(() =>
    timeSlots(freeIntervals(props.date, props.bookings, props.now))
);
const meetings = computed(() =>
    props.bookings.map((booking) => {
        const start = toMinutes(booking.start);
        const duration = toMinutes(booking.end) - start;
        const name = booking.title || "Без названия";
        return {
            booking,
            name,
            label: `«${name}» с ${booking.start} до ${booking.end}`,
            compact: duration < 55,
            position: placement(start, duration),
        };
    })
);

function percent(minutes: number) {
    return (minutes / workday) * 100 + "%";
}

function placement(start: number, duration: number) {
    return { top: percent(start - OPENING), height: percent(duration) };
}
</script>

<template>
    <div
        class="timeline"
        role="group"
        :aria-label="'Расписание на ' + fullDate(date)"
    >
        <div
            v-if="elapsed"
            aria-hidden="true"
            class="elapsed"
            :style="{ height: percent(elapsed) }"
        ></div>
        <div
            v-for="hour in hours"
            :key="hour"
            class="hour"
            :style="{ top: percent(hour - OPENING) }"
            aria-hidden="true"
        >
            <span v-if="!showClock || Math.abs(current - hour) > 16">
                {{ formatTime(hour) }}
            </span>
        </div>
        <button
            v-for="slot in slots"
            :key="slot.start"
            type="button"
            class="slot"
            :style="placement(slot.start, slot.height)"
            :aria-label="
                'Выбрать время с ' + slot.time.start + ' до ' + slot.time.end
            "
            @click="emit('select', slot.time)"
        >
            <Plus :size="16" /> {{ slot.time.start }} – {{ slot.time.end }}
        </button>
        <article
            v-for="{ booking, name, label, compact, position } in meetings"
            :key="booking.id"
            class="meeting"
            :class="{ compact, editing: editingId === booking.id }"
            :style="position"
        >
            <button
                type="button"
                class="meeting-details"
                :aria-label="'Открыть бронь ' + label"
                :title="name"
                @click="emit('edit', booking)"
            >
                <strong>{{ name }}</strong>
                <span>{{ booking.start }} – {{ booking.end }}</span>
            </button>
            <button
                type="button"
                class="icon-button edit"
                :aria-label="'Редактировать ' + label"
                title="Редактировать"
                @click="emit('edit', booking)"
            >
                <Pencil :size="16" />
            </button>
            <button
                type="button"
                class="icon-button delete"
                :aria-label="'Удалить ' + label"
                title="Удалить"
                @click="emit('remove', booking)"
            >
                <Trash2 :size="16" />
            </button>
        </article>
        <div
            v-if="showClock"
            class="now"
            :style="{ top: percent(elapsed) }"
            aria-hidden="true"
        >
            <span>{{ formatTime(current) }}</span>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

.timeline {
    --gutter: 64px;

    position: relative;
    height: clamp(522px, 61vh, 684px);
    margin: 20px 26px 33px calc(var(--gutter) + 22px);
    font-variant-numeric: tabular-nums;
}

.elapsed,
.hour,
.slot,
.meeting,
.now {
    position: absolute;
    right: 0;
    left: 0;
}

.elapsed {
    top: 0;
    background: repeating-linear-gradient(
        130deg,
        #fafbfc 0 5px,
        #f1f2f6 5px 6px
    );
}

.hour {
    font-size: 13px;
    font-weight: 610;
    color: #65697e;
    pointer-events: none;
    border-top: 1px solid #e6e8f0;
}

.hour span,
.now span {
    position: absolute;
    top: -1px;
    left: calc(0px - var(--gutter));
    width: 52px;
    text-align: center;
    transform: translateY(-50%);
}

.slot {
    display: flex;
    gap: 6px;
    align-items: center;
    justify-content: center;
    width: 100%;
    font-size: 13px;
    font-weight: 700;
    color: var(--accent);
    border-radius: 6px;
    opacity: 0;
    transition: opacity 0.12s;

    &:hover,
    &:focus-visible {
        background: var(--tint);
        opacity: 1;
    }
}

.meeting {
    --stripe: #8a71ed;
    --ink: #483397;
    --fill: #f0ecff;

    z-index: 1;
    display: flex;
    align-items: center;
    padding-right: 10px;
    overflow: hidden;
    color: var(--ink);
    background: var(--fill);
    border-block: 2px solid white;
    border-radius: 10px;

    &:nth-of-type(3n + 2) {
        --stripe: #4093ee;
        --ink: #225990;
        --fill: #e8f3ff;
    }

    &:nth-of-type(3n) {
        --stripe: #21b69d;
        --ink: #126557;
        --fill: #dff7f0;
    }

    &::before {
        width: 4px;
        height: 100%;
        content: "";
        background: var(--stripe);
    }

    &.editing {
        box-shadow: inset 0 0 0 2px var(--stripe);
    }

    &:has(:focus-visible) {
        outline: 2px solid var(--ink);
        outline-offset: 1px;
    }

    .icon-button {
        max-height: 100%;
        color: inherit;

        &:hover,
        &:focus-visible {
            background: rgb(255 255 255 / 79%);
        }
    }

    .delete:hover {
        color: var(--danger);
    }
}

.meeting-details {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 1px;
    align-items: flex-start;
    justify-content: center;
    min-width: 0;
    height: 100%;
    padding: 0 14px;

    strong {
        min-width: 0;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        font-size: 15px;
        font-weight: 750;
        white-space: nowrap;
    }

    span {
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
    }
}

.compact {
    .meeting-details {
        flex-direction: row;
        gap: 12px;
        align-items: center;
        justify-content: start;
    }

    strong {
        font-size: 13px;
    }
}

.now {
    z-index: 0;
    font-size: 12px;
    font-weight: 750;
    color: white;
    pointer-events: none;
    border-top: 1.5px solid #ef5162;

    span {
        padding: 2px 0;
        background: #d9324b;
        border-radius: 6px;
    }

    &::before {
        position: absolute;
        top: -5px;
        left: -3px;
        width: 8px;
        height: 8px;
        content: "";
        background: #ef5162;
        border-radius: 50%;
    }
}

@media (width <= screen.$mobile) {
    .timeline {
        --gutter: 52px;

        height: 558px;
        margin-inline: 60px 12px;
    }

    .hour {
        font-size: 12px;
    }

    .hour span,
    .now span {
        width: 45px;
    }

    .meeting {
        padding-right: 4px;
    }

    .meeting-details {
        padding-inline: 8px;

        strong {
            font-size: 13px;
        }
    }

    .meeting .icon-button {
        width: 30px;
    }

    .compact {
        .meeting-details {
            gap: 6px;
        }

        span {
            font-size: 11px;
        }

        .edit {
            display: none;
        }
    }
}
</style>
