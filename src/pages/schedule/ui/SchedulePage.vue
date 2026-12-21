<script setup lang="ts">
import { ref, useTemplateRef, watch } from "vue";
import {
    CalendarCheck,
    Check,
    LoaderCircle,
    Plus,
    RefreshCw,
} from "@lucide/vue";
import { DayTimeline } from "@/widgets/day-timeline";
import {
    BookingForm,
    DeleteBookingDialog,
    useSchedule,
} from "@/features/manage-booking";
import {
    bookingsApi,
    type Booking,
    type BookingTime,
} from "@/entities/booking";
import { useClock } from "@/shared/lib/clock";
import { fullDate } from "@/shared/lib/date";
import { UiWeekNavigation } from "@/shared/ui";
import RoomDetails from "./RoomDetails.vue";
import ScheduleHeader from "./ScheduleHeader.vue";

defineOptions({ name: "SchedulePage" });

const now = useClock();
const {
    today,
    date,
    bookings,
    editing,
    draft,
    title,
    free,
    problem,
    pending,
    loading,
    loadError,
    actionError,
    confirmation,
    refresh,
    selectTime,
    selectDay,
    edit,
    reset,
    submit,
    remove,
} = useSchedule(bookingsApi, now);

const form = useTemplateRef<InstanceType<typeof BookingForm>>("form");
const toDelete = ref<Booking>();

function editMeeting(booking: Booking) {
    edit(booking);
    form.value?.focus();
}

function pickSlot(time: BookingTime) {
    selectTime(time);
    form.value?.focus();
}

function confirmRemove(booking: Booking) {
    actionError.value = "";
    toDelete.value = booking;
}

async function deleteMeeting() {
    if (!toDelete.value || pending.value) {
        return;
    }
    await remove(toDelete.value);
    if (!actionError.value) {
        closeDeleteDialog();
    }
}

function closeDeleteDialog() {
    toDelete.value = undefined;
    actionError.value = "";
}

watch(confirmation, (message, _, onCleanup) => {
    if (!message) {
        return;
    }
    const timeout = window.setTimeout(() => {
        confirmation.value = "";
    }, 3500);
    onCleanup(() => window.clearTimeout(timeout));
});

refresh();
</script>

<template>
    <ScheduleHeader :now="now" />
    <main class="container layout">
        <section
            id="schedule"
            class="panel schedule"
            :inert="!!pending"
            aria-label="Расписание переговорной"
        >
            <UiWeekNavigation :date="date" :today="today" @select="selectDay" />
            <div class="schedule-heading">
                <h2>Расписание</h2>
                <span class="date-caption" aria-live="polite">{{
                    fullDate(date)
                }}</span>
                <a class="primary mobile-action" href="#booking">
                    <Plus :size="18" />
                    {{ editing ? "Изменить бронь" : "Новая бронь" }}
                </a>
                <button
                    type="button"
                    class="icon-button"
                    aria-label="Обновить расписание"
                    title="Обновить расписание"
                    :disabled="loading"
                    @click="refresh"
                >
                    <RefreshCw :size="17" :class="{ spin: loading }" />
                </button>
            </div>
            <div v-if="loadError" role="alert" class="load-state">
                <strong>Не удалось загрузить расписание</strong>
                <p>{{ loadError }}</p>
                <button type="button" class="secondary" @click="refresh">
                    Повторить
                </button>
            </div>
            <div v-else-if="loading" class="load-state" role="status">
                <LoaderCircle :size="24" class="spin" /> Загружаем расписание…
            </div>
            <template v-else>
                <p v-if="!bookings.length" class="empty" role="status">
                    <CalendarCheck :size="17" /> На этот день пока нет
                    бронирований
                </p>
                <DayTimeline
                    :bookings="bookings"
                    :date="date"
                    :today="today"
                    :now="now"
                    :editing-id="editing?.id"
                    @edit="editMeeting"
                    @select="pickSlot"
                    @remove="confirmRemove"
                />
            </template>
        </section>

        <aside
            id="booking"
            class="panel booking"
            :inert="!!pending"
            aria-label="Бронирование"
        >
            <RoomDetails />
            <BookingForm
                ref="form"
                v-model:title="title"
                :draft="draft"
                :today="today"
                :editing="!!editing"
                :free="free"
                :loading="loading || !!loadError"
                :saving="pending === 'save'"
                :invalid="!!problem"
                :error="actionError || problem"
                @submit="submit"
                @date="selectDay"
                @time="selectTime"
                @cancel="reset"
            />
            <a class="return-link" href="#schedule">К расписанию</a>
        </aside>
    </main>
    <div role="status" class="notification">
        <Transition>
            <div v-if="confirmation" class="toast">
                <Check :size="18" /> {{ confirmation }}
            </div>
        </Transition>
    </div>
    <DeleteBookingDialog
        v-if="toDelete"
        :booking="toDelete"
        :pending="pending === 'delete'"
        :error="actionError"
        @confirm="deleteMeeting"
        @close="closeDeleteDialog"
    />
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

.layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(345px, 33vw, 388px);
    gap: 24px;
    align-items: start;
    margin-block: 30px 44px;
}

.panel {
    background: white;
    border: 1px solid var(--border);
    border-radius: 20px;
    box-shadow:
        0 5px 16px #23205204,
        0 2px 3px #23205203;
}

.schedule {
    min-width: 0;
}

.schedule-heading,
.empty,
.toast {
    display: flex;
    align-items: center;
}

.schedule-heading {
    gap: 12px;
    margin: 14px 24px 0 26px;
}

.schedule-heading h2 {
    font-size: 18px;
}

.date-caption {
    font-size: 13px;
    font-weight: 570;
    color: var(--muted);
}

.schedule-heading .icon-button {
    margin-right: -6px;
    margin-left: auto;
}

.load-state {
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: center;
    justify-content: center;
    height: calc(clamp(522px, 61vh, 684px) + 53px);
    padding: 24px;
    font-size: 14px;
    color: var(--muted);
    text-align: center;
}

.load-state strong {
    font-size: 16px;
    color: var(--text);
}

.empty {
    gap: 7px;
    margin: 10px 24px 26px;
    font-size: 13px;
    color: var(--muted);
}

.empty svg {
    color: var(--accent);
}

.booking {
    overflow: hidden;
    scroll-margin-top: 16px;
}

.mobile-action,
.return-link {
    display: none;
}

.notification {
    position: fixed;
    bottom: 32px;
    left: 50%;
    z-index: 3;
    pointer-events: none;
    transform: translateX(-50%);
}

.toast {
    gap: 9px;
    width: max-content;
    max-width: 92vw;
    padding: 14px 20px;
    font-size: 14px;
    font-weight: 680;
    color: white;
    background: #23243b;
    border-radius: 12px;
    box-shadow: 0 8px 24px #15133d22;
}

.toast svg {
    color: #72edc2;
}

.v-enter-active,
.v-leave-active {
    transition:
        opacity 0.2s,
        transform 0.2s;
}

.v-enter-from,
.v-leave-to {
    opacity: 0;
    transform: translateY(8px);
}

@media (width <= screen.$compact) {
    .layout {
        gap: 16px;
    }
}

@media (width <= screen.$tablet) {
    .layout {
        grid-template-columns: 1fr;
        margin-block: 16px 28px;
    }

    .panel {
        border-radius: 16px;
    }

    .booking {
        width: 100%;
    }

    .mobile-action {
        display: inline-flex;
        gap: 5px;
        min-height: 36px;
        padding-inline: 10px;
        margin-left: auto;
        font-size: 13px;
        text-decoration: none;
    }

    .schedule-heading .icon-button {
        margin-left: 0;
    }

    .return-link {
        display: block;
        padding: 0 0 20px;
        font-size: 14px;
        font-weight: 680;
        color: var(--accent);
        text-align: center;
        text-decoration: none;
    }

    .notification {
        bottom: 72px;
    }
}

@media (width <= screen.$mobile) {
    .schedule-heading {
        gap: 9px;
        margin: 10px 14px 0;
    }

    .schedule-heading h2 {
        font-size: 16px;
    }

    .date-caption {
        display: none;
    }

    .empty {
        margin-inline: 14px;
    }
}

@media (width <= screen.$small-mobile) {
    .mobile-action {
        padding-inline: 8px;
        font-size: 12px;
    }

    .mobile-action svg {
        display: none;
    }
}
</style>
