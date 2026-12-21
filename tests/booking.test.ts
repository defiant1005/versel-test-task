import { describe, expect, it } from "vitest";
import { formatTime, localDateKey, toMinutes } from "@/shared/lib/date";
import {
    freeIntervals,
    validateBooking,
    type Booking,
} from "@/entities/booking";

const date = "2028-02-29";
const morning = new Date(2028, 1, 29, 8);
const meeting: Booking = { id: "m1", date, start: "10:00", end: "11:00" };

describe("Локальные дата и время", () => {
    it("сохраняет календарный день по обе стороны полуночи", () => {
        expect(localDateKey(new Date(2027, 11, 31, 23, 59))).toBe("2027-12-31");
        expect(localDateKey(new Date(2028, 0, 1, 0, 1))).toBe("2028-01-01");
    });

    it.each([
        ["00:00", 0],
        ["09:05", 545],
        ["23:59", 1439],
    ] as const)("переводит %s в минуты и обратно", (time, minutes) => {
        expect(toMinutes(time)).toBe(minutes);
        expect(formatTime(minutes)).toBe(time);
    });
});

describe("Проверка брони", () => {
    it.each([
        "",
        "2028-2-29",
        "2027-02-29",
        "2028-04-31",
        "2028-13-01",
        "2028-01-01T10:00",
    ])('отклоняет некорректную дату "%s"', (date) => {
        expect(validateBooking({ ...meeting, date }, [], morning)?.code).toBe(
            "invalid"
        );
    });

    it.each([
        "",
        "9:30",
        "09:3",
        "09:60",
        "24:00",
        "09:30:00",
        " 09:30",
        "10:0x",
    ])('отклоняет некорректное время "%s"', (time) => {
        expect(toMinutes(time)).toBeNaN();
        expect(
            validateBooking({ ...meeting, start: time }, [], morning)?.code
        ).toBe("invalid");
        expect(
            validateBooking({ ...meeting, end: time }, [], morning)?.code
        ).toBe("invalid");
    });

    it.each([
        ["08:59", "09:30"],
        ["17:30", "18:01"],
        ["11:00", "11:00"],
        ["11:00", "10:00"],
        ["12:00", "12:29"],
        ["12:00", "14:01"],
    ])("отклоняет интервал %s–%s", (start, end) => {
        expect(validateBooking({ date, start, end }, [], morning)?.code).toBe(
            "invalid"
        );
    });

    it.each([
        ["09:00", "09:30"],
        ["09:05", "10:00"],
        ["11:00", "11:30"],
        ["16:00", "18:00"],
    ])("разрешает интервал %s–%s с учётом соседних встреч", (start, end) => {
        expect(
            validateBooking({ date, start, end }, [meeting], morning)
        ).toBeNull();
    });

    it.each([
        ["09:30", "10:01"],
        ["10:59", "11:30"],
        ["10:00", "11:00"],
        ["10:15", "10:45"],
        ["09:30", "11:30"],
    ])("находит пересечение %s–%s с бронью 10:00–11:00", (start, end) => {
        expect(
            validateBooking({ date, start, end }, [meeting], morning)?.code
        ).toBe("conflict");
    });

    it("пропускает другой день и только свою бронь при редактировании", () => {
        const tomorrow = { ...meeting, date: "2028-03-01" };
        const other = { ...meeting, id: "m2", start: "11:00", end: "12:00" };
        expect(validateBooking(tomorrow, [meeting], morning)).toBeNull();
        expect(
            validateBooking(meeting, [meeting], morning, meeting.id)
        ).toBeNull();
        expect(
            validateBooking(other, [meeting, other], morning, meeting.id)?.code
        ).toBe("conflict");
    });

    it("разрешает начало ровно сейчас и отклоняет прошедшее время", () => {
        const now = new Date(2028, 1, 29, 10);
        expect(validateBooking(meeting, [], now)).toBeNull();
        expect(
            validateBooking(meeting, [], new Date(now.getTime() + 1))?.code
        ).toBe("past");
        expect(validateBooking(meeting, [], new Date(2028, 2, 1))?.code).toBe(
            "past"
        );
    });
});

describe("Свободное время", () => {
    it("сортирует интервалы, исключает короткие окна и учитывает только выбранную дату", () => {
        const bookings = [
            { ...meeting, id: "m2", start: "11:29", end: "12:15" },
            { ...meeting, id: "m3", start: "12:45", end: "14:45" },
            {
                ...meeting,
                id: "m4",
                date: "2028-03-01",
                start: "15:00",
                end: "16:00",
            },
            meeting,
        ];
        expect(freeIntervals(date, bookings, morning)).toEqual([
            { start: 540, end: 600 },
            { start: 735, end: 765 },
            { start: 885, end: 1080 },
        ]);
        expect(bookings[0]?.id).toBe("m2");
    });

    it("округляет текущее время вверх и освобождает редактируемую бронь", () => {
        const now = new Date(2028, 1, 29, 10, 4, 1);
        expect(freeIntervals(date, [meeting], now)).toEqual([
            { start: 660, end: 1080 },
        ]);
        expect(freeIntervals(date, [meeting], now, meeting.id)).toEqual([
            { start: 605, end: 1080 },
        ]);
    });

    it("предлагает последние полчаса вплоть до начала последнего слота", () => {
        const lastStart = new Date(2028, 1, 29, 17, 30);
        expect(freeIntervals(date, [], lastStart)).toEqual([
            { start: 1050, end: 1080 },
        ]);
        expect(
            freeIntervals(date, [], new Date(lastStart.getTime() + 1))
        ).toEqual([]);
    });

    it("исключает прошедшие и неверные даты, открывает весь следующий день", () => {
        const evening = new Date(2028, 1, 29, 22);
        expect(freeIntervals("2028-02-28", [], morning)).toEqual([]);
        expect(freeIntervals("2028-02-30", [], morning)).toEqual([]);
        expect(freeIntervals(date, [meeting], evening)).toEqual([]);
        expect(freeIntervals("2028-03-01", [meeting], evening)).toEqual([
            { start: 540, end: 1080 },
        ]);
    });
});
