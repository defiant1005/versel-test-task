import {
    formatTime,
    isDateKey,
    localDateKey,
    toMinutes,
} from "@/shared/lib/date";

export interface BookingTime {
    start: string;
    end: string;
}

export interface BookingDraft extends BookingTime {
    date: string;
    title?: string;
}

export interface Booking extends BookingDraft {
    id: string;
}

export interface Interval {
    start: number;
    end: number;
}

interface BookingError {
    code: "conflict" | "invalid" | "past";
    message: string;
}

export const OPENING = 9 * 60;
export const CLOSING = 18 * 60;
export const MIN_DURATION = 30;
export const MAX_DURATION = 120;

function bookedIntervals(
    date: string,
    bookings: readonly Booking[],
    editingId?: string
): Interval[] {
    return bookings
        .filter((booking) => booking.date === date && booking.id !== editingId)
        .map((booking) => ({
            start: toMinutes(booking.start),
            end: toMinutes(booking.end),
        }));
}

export function validateBooking(
    draft: BookingDraft,
    bookings: readonly Booking[],
    now: Date,
    editingId?: string
): BookingError | null {
    if (!isDateKey(draft.date)) {
        return { code: "invalid", message: "Укажите корректную дату" };
    }

    const start = toMinutes(draft.start);
    const end = toMinutes(draft.end);
    if (Number.isNaN(start) || Number.isNaN(end)) {
        return { code: "invalid", message: "Укажите время начала и окончания" };
    }
    if (start >= end) {
        return {
            code: "invalid",
            message: "Окончание должно быть позже начала",
        };
    }
    if (start < OPENING || end > CLOSING) {
        return {
            code: "invalid",
            message: "Переговорная доступна с 09:00 до 18:00",
        };
    }
    if (end - start < MIN_DURATION || end - start > MAX_DURATION) {
        return {
            code: "invalid",
            message: "Длительность брони — от 30 минут до 2 часов",
        };
    }
    if (new Date(`${draft.date}T${draft.start}`) < now) {
        return { code: "past", message: "Время начала уже прошло" };
    }

    const conflict = bookedIntervals(draft.date, bookings, editingId).find(
        (slot) => start < slot.end && end > slot.start
    );
    if (conflict) {
        const message = `Время занято с ${formatTime(conflict.start)} до ${formatTime(conflict.end)}`;
        return { code: "conflict", message };
    }
    return null;
}

export function freeIntervals(
    date: string,
    bookings: readonly Booking[],
    now: Date,
    editingId?: string
): Interval[] {
    const today = localDateKey(now);
    if (!isDateKey(date) || date < today) {
        return [];
    }

    let cursor = OPENING;
    if (date === today) {
        const partialMinute = now.getSeconds() > 0 || now.getMilliseconds() > 0;
        const minute =
            now.getHours() * 60 + now.getMinutes() + (partialMinute ? 1 : 0);
        cursor = Math.max(cursor, minute);
    }

    const busy = bookedIntervals(date, bookings, editingId).sort(
        (a, b) => a.start - b.start
    );
    const free: Interval[] = [];
    for (const slot of busy) {
        if (slot.start - cursor >= MIN_DURATION) {
            free.push({ start: cursor, end: slot.start });
        }
        cursor = Math.max(cursor, slot.end);
    }
    if (CLOSING - cursor >= MIN_DURATION) {
        free.push({ start: cursor, end: CLOSING });
    }
    return free;
}
