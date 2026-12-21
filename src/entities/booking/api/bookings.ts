import { localDateKey, shiftDay } from "@/shared/lib/date";
import {
    validateBooking,
    type Booking,
    type BookingDraft,
} from "../model/booking";
import { bookingApiError, isBookingApiError } from "./errors";

export interface BookingsApi {
    list(date: string): Promise<Booking[]>;
    create(draft: BookingDraft): Promise<Booking>;
    update(original: Booking, draft: BookingDraft): Promise<Booking>;
    remove(original: Booking): Promise<void>;
}

const storageKey = "roomly.bookings.v1";

function initialBookings(): Booking[] {
    const date = localDateKey(new Date());
    return [
        {
            id: "sprint",
            date,
            start: "09:30",
            end: "10:30",
            title: "Планирование спринта",
        },
        {
            id: "design",
            date,
            start: "11:30",
            end: "12:30",
            title: "Дизайн-ревью",
        },
        {
            id: "team",
            date,
            start: "14:00",
            end: "15:30",
            title: "Встреча с командой",
        },
        {
            id: "project",
            date: shiftDay(date, 1),
            start: "10:00",
            end: "11:00",
            title: "Обсуждение проекта",
        },
    ];
}

function writeBookings(bookings: Booking[]) {
    localStorage.setItem(storageKey, JSON.stringify(bookings));
}

function isBookingList(data: unknown): data is Booking[] {
    if (!Array.isArray(data)) {
        return false;
    }
    const ids = new Set<string>();
    const now = new Date();
    return data.every((booking) => {
        if (
            typeof booking?.id !== "string" ||
            !booking.id.trim() ||
            ids.has(booking.id)
        ) {
            return false;
        }
        ids.add(booking.id);
        return (
            typeof booking.date === "string" &&
            typeof booking.start === "string" &&
            typeof booking.end === "string" &&
            (booking.title === undefined ||
                typeof booking.title === "string") &&
            validateBooking(booking, [], now)?.code !== "invalid"
        );
    });
}

function readBookings(): Booking[] {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) {
        const bookings = initialBookings();
        writeBookings(bookings);
        return bookings;
    }

    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        data = null;
    }
    if (!isBookingList(data)) {
        throw bookingApiError(
            500,
            "Сохранённые данные бронирований повреждены"
        );
    }
    return data;
}

async function request<T>(
    delay: number,
    action: (bookings: Booking[]) => T
): Promise<T> {
    await new Promise((resolve) => setTimeout(resolve, delay));
    if (navigator.onLine === false) {
        throw bookingApiError(
            0,
            "Нет подключения к сети. Проверьте соединение и попробуйте снова"
        );
    }

    const run = () => action(readBookings());
    try {
        if (navigator.locks) {
            return await navigator.locks.request(storageKey, run);
        }
        return run();
    } catch (error) {
        if (isBookingApiError(error)) {
            throw error;
        }
        throw bookingApiError(
            500,
            "Проверьте доступ к хранилищу браузера и попробуйте снова"
        );
    }
}

function findOriginal(bookings: Booking[], original: Booking): number {
    const index = bookings.findIndex((booking) => booking.id === original.id);
    const current = bookings[index];
    if (!current) {
        throw bookingApiError(404, "Эта бронь уже удалена.", true);
    }
    if (
        current.date !== original.date ||
        current.start !== original.start ||
        current.end !== original.end ||
        current.title !== original.title
    ) {
        throw bookingApiError(
            409,
            "Бронь уже изменили в другой вкладке.",
            true
        );
    }
    return index;
}

function save(draft: BookingDraft, original?: Booking) {
    return request(350, (bookings) => {
        const index = original
            ? findOriginal(bookings, original)
            : bookings.length;
        const error = validateBooking(
            draft,
            bookings,
            new Date(),
            original?.id
        );
        if (error) {
            throw bookingApiError(
                error.code === "conflict" ? 409 : 422,
                error.message
            );
        }

        const id =
            original?.id ??
            crypto.getRandomValues(new Uint32Array(4)).join("-");
        const { date, start, end } = draft;
        const booking: Booking = { id, date, start, end };
        const title = draft.title?.trim();
        if (title) {
            booking.title = title;
        }
        bookings[index] = booking;
        writeBookings(bookings);
        return booking;
    });
}

export const bookingsApi: BookingsApi = {
    list(date) {
        return request(220, (bookings) =>
            bookings
                .filter((booking) => booking.date === date)
                .sort((a, b) => a.start.localeCompare(b.start))
        );
    },
    create: (draft) => save(draft),
    update: (original, draft) => save(draft, original),
    remove(original) {
        return request(350, (bookings) => {
            bookings.splice(findOriginal(bookings, original), 1);
            writeBookings(bookings);
        });
    },
};
