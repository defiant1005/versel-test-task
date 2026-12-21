import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    bookingApiError,
    bookingsApi,
    isBookingApiError,
} from "@/entities/booking";

const today = "2028-12-31";
const tomorrow = "2029-01-01";
const draft = { date: tomorrow, start: "09:00", end: "10:00" };
let snapshot: string | null;

function finish<T>(request: Promise<T>) {
    vi.runAllTimers();
    return request;
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2028, 11, 31, 16));
    vi.stubGlobal("navigator", { onLine: true });
    snapshot = null;
    vi.stubGlobal("localStorage", {
        getItem: () => snapshot,
        setItem: (_key: string, value: string) => {
            snapshot = value;
        },
    });
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe("API бронирований", () => {
    it("отличает ошибки API от других ошибок приложения", () => {
        const error = bookingApiError(503, "Сервис недоступен");
        expect(isBookingApiError(error)).toBe(true);
        expect(isBookingApiError(new Error("Ошибка приложения"))).toBe(false);
        expect(isBookingApiError(null)).toBe(false);
    });

    it("создаёт примеры один раз и позволяет удалить даже прошедшие встречи", async () => {
        const meetings = await finish(bookingsApi.list(today));
        expect(meetings.map((item) => item.start)).toEqual([
            "09:30",
            "11:30",
            "14:00",
        ]);
        expect(await finish(bookingsApi.list(tomorrow))).toHaveLength(1);
        expect(await finish(bookingsApi.list("2029-01-02"))).toEqual([]);

        for (const meeting of meetings) {
            await finish(bookingsApi.remove(meeting));
        }
        expect(await finish(bookingsApi.list(today))).toEqual([]);
    });

    it("при двух одновременных запросах отдаёт время только первой встрече", async () => {
        const first = bookingsApi.create(draft);
        const second = bookingsApi.create({ ...draft, start: "09:30" });
        const created = await finish(first);
        await expect(second).rejects.toMatchObject({
            status: 409,
            stale: false,
        });
        const meetings = await finish(bookingsApi.list(tomorrow));
        expect(meetings).toHaveLength(2);
        expect(meetings[0]).toEqual(created);
    });

    it("позволяет переименовать встречу и отклоняет изменения устаревшей копии", async () => {
        const original = await finish(bookingsApi.create(draft));
        const updated = await finish(
            bookingsApi.update(original, { ...draft, title: "Планёрка" })
        );
        expect(updated.id).toBe(original.id);

        await expect(
            finish(bookingsApi.update(original, draft))
        ).rejects.toMatchObject({ status: 409, stale: true });
        await expect(
            finish(bookingsApi.remove(original))
        ).rejects.toMatchObject({
            status: 409,
            stale: true,
        });
        await finish(bookingsApi.remove(updated));
        await expect(
            finish(bookingsApi.update(updated, draft))
        ).rejects.toMatchObject({ status: 404, stale: true });
    });

    it("проверяет новое время при переносе и сохраняет исходную бронь в случае ошибки", async () => {
        const original = await finish(bookingsApi.create(draft));
        const past = { ...draft, date: today };
        const busy = { ...draft, end: "10:30" };
        await expect(
            finish(bookingsApi.update(original, past))
        ).rejects.toMatchObject({ status: 422 });
        await expect(
            finish(bookingsApi.update(original, busy))
        ).rejects.toMatchObject({ status: 409 });
        expect(await finish(bookingsApi.list(tomorrow))).toContainEqual(
            original
        );
    });

    it.each(["{", "{}", '[{"id":"x"}]'])(
        "сохраняет повреждённые данные без изменений (%s)",
        async (raw) => {
            snapshot = raw;
            await expect(
                finish(bookingsApi.create(draft))
            ).rejects.toMatchObject({
                status: 500,
            });
            expect(snapshot).toBe(raw);
        }
    );

    it("возвращает ошибку без записи, если пропала сеть", async () => {
        vi.stubGlobal("navigator", { onLine: false });
        await expect(finish(bookingsApi.create(draft))).rejects.toMatchObject({
            status: 0,
        });
        expect(snapshot).toBeNull();
    });

    it("сообщает об ошибке, если браузер отклонил запись", async () => {
        const request = vi.fn(async (_name: string, run: () => unknown) =>
            run()
        );
        vi.stubGlobal("navigator", { onLine: true, locks: { request } });
        snapshot = "[]";
        localStorage.setItem = () => {
            throw new DOMException("Quota exceeded", "QuotaExceededError");
        };

        await expect(finish(bookingsApi.create(draft))).rejects.toMatchObject({
            status: 500,
        });
        expect(request).toHaveBeenCalledOnce();
        expect(snapshot).toBe("[]");
    });
});
