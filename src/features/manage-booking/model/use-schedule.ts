import { computed, ref, type Ref } from "vue";
import {
    freeIntervals,
    isBookingApiError,
    suggestTime,
    validateBooking,
    type Booking,
    type BookingDraft,
    type BookingsApi,
    type BookingTime,
} from "@/entities/booking";
import { localDateKey } from "@/shared/lib/date";

function errorMessage(error: unknown) {
    if (isBookingApiError(error)) {
        return error.message;
    }
    return "Что-то пошло не так. Попробуйте ещё раз.";
}

export function useSchedule(api: BookingsApi, now: Ref<Date>) {
    const today = computed(() => localDateKey(now.value));
    const date = ref(today.value);
    const bookings = ref<Booking[]>([]);
    const editing = ref<Booking>();
    const title = ref("");
    const start = ref("");
    const end = ref("");
    const loading = ref(false);
    const pending = ref<"save" | "delete" | null>(null);
    const loadError = ref("");
    const actionError = ref("");
    const confirmation = ref("");
    let latestLoad = 0;

    const draft = computed<BookingDraft>(() => ({
        date: date.value,
        title: title.value,
        start: start.value,
        end: end.value,
    }));

    const free = computed(() =>
        freeIntervals(date.value, bookings.value, now.value, editing.value?.id)
    );
    const problem = computed(() => {
        if (loading.value || loadError.value) {
            return "";
        }
        if (date.value < today.value) {
            return "Бронировать можно только на сегодня или будущую дату.";
        }
        if (!free.value.length) {
            return "Свободного времени на этот день нет. Выберите другую дату.";
        }
        return (
            validateBooking(
                draft.value,
                bookings.value,
                now.value,
                editing.value?.id
            )?.message ?? ""
        );
    });

    function selectTime(time: Partial<BookingTime>) {
        if (time.start !== undefined) {
            start.value = time.start;
        }
        if (time.end !== undefined) {
            end.value = time.end;
        }
        actionError.value = "";
        confirmation.value = "";
    }

    function selectFirstAvailableTime() {
        const first = free.value[0];
        const time = first ? suggestTime(first) : { start: "", end: "" };
        selectTime(time);
    }

    async function loadDay() {
        const requestId = ++latestLoad;
        loading.value = true;
        loadError.value = "";
        try {
            const result = await api.list(date.value);
            if (requestId !== latestLoad) {
                return;
            }
            bookings.value = result;
            if (
                !start.value &&
                !end.value &&
                !editing.value &&
                !actionError.value
            ) {
                selectFirstAvailableTime();
            }
        } catch (error) {
            if (requestId === latestLoad) {
                loadError.value = errorMessage(error);
            }
        } finally {
            if (requestId === latestLoad) {
                loading.value = false;
            }
        }
    }

    function refresh() {
        actionError.value = "";
        return loadDay();
    }

    function selectDay(nextDate: string) {
        if (pending.value || nextDate === date.value) {
            return;
        }
        date.value = nextDate;
        bookings.value = [];
        confirmation.value = "";
        actionError.value = "";
        if (!editing.value) {
            selectTime({ start: "", end: "" });
        }
        return loadDay();
    }

    function edit(booking: Booking) {
        editing.value = booking;
        title.value = booking.title ?? "";
        selectTime(booking);
    }

    function reset() {
        editing.value = undefined;
        title.value = "";
        selectFirstAvailableTime();
    }

    async function handleFailure(error: unknown, original?: Booking) {
        actionError.value = errorMessage(error);
        if (!isBookingApiError(error)) {
            return;
        }
        if (error.status !== 409 && error.status !== 404) {
            return;
        }
        if (error.stale && original && editing.value?.id === original.id) {
            editing.value = undefined;
            actionError.value =
                error.message + " Ваши данные перенесены в форму новой брони.";
        } else if (error.status === 409 && !error.stale) {
            actionError.value = error.message + ". Выберите другой интервал.";
        }
        await loadDay();
    }

    async function submit() {
        if (
            loading.value ||
            pending.value ||
            loadError.value ||
            problem.value
        ) {
            return;
        }
        pending.value = "save";
        confirmation.value = "";
        actionError.value = "";
        const original = editing.value;
        try {
            if (original) {
                await api.update(original, draft.value);
            } else {
                await api.create(draft.value);
            }
            await loadDay();
            const message = original
                ? "Изменения сохранены"
                : "Переговорная забронирована";
            reset();
            confirmation.value = message;
        } catch (error) {
            await handleFailure(error, original);
        } finally {
            pending.value = null;
        }
    }

    async function remove(booking: Booking) {
        if (loading.value || pending.value) {
            return;
        }
        pending.value = "delete";
        confirmation.value = "";
        actionError.value = "";
        try {
            await api.remove(booking);
            await loadDay();
            if (editing.value?.id === booking.id) {
                reset();
            }
            confirmation.value = "Бронь удалена";
        } catch (error) {
            await handleFailure(error, booking);
        } finally {
            pending.value = null;
        }
    }

    return {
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
    };
}
