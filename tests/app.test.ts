import { createApp, nextTick } from "vue";
import { fireEvent, screen } from "@testing-library/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/app/App.vue";
import { bookingsApi, bookingApiError } from "@/entities/booking";

let app: ReturnType<typeof createApp>;

function render() {
    app = createApp(App);
    app.mount(document.body.appendChild(document.createElement("div")));
}

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2028, 1, 28, 8));
    localStorage.clear();
    HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
    app.unmount();
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.useRealTimers();
});

function button(name: string) {
    return screen.getByRole<HTMLButtonElement>("button", { name });
}

function input(name: string | RegExp) {
    return screen.getByLabelText<HTMLInputElement>(name);
}

function enterValue(label: string | RegExp, value: string) {
    fireEvent.input(input(label), { target: { value } });
}

describe("Бронирование в интерфейсе", () => {
    it("показывает ошибку и повторно загружает расписание", async () => {
        vi.spyOn(bookingsApi, "list").mockRejectedValueOnce(
            bookingApiError(503, "Сервис недоступен")
        );
        render();
        expect(screen.getByText("Загружаем расписание…")).toBeTruthy();
        await vi.advanceTimersByTimeAsync(0);

        expect(screen.getByRole("alert").textContent).toContain(
            "Сервис недоступен"
        );
        expect(button("Забронировать").disabled).toBe(true);
        fireEvent.click(button("Повторить"));
        await vi.advanceTimersByTimeAsync(250);
        expect(screen.getAllByRole("article")).toHaveLength(3);
    });

    it("при конфликте обновляет день и сохраняет все поля, затем отправляет исправленную бронь один раз", async () => {
        render();
        await vi.advanceTimersByTimeAsync(250);
        enterValue(/Название встречи/, "Демо");
        enterValue("Начало", "16:00");
        enterValue("Окончание", "17:00");

        const concurrent = bookingsApi.create({
            date: "2028-02-28",
            title: "Внешняя встреча",
            start: "16:30",
            end: "17:00",
        });
        await vi.advanceTimersByTimeAsync(400);
        await concurrent;
        expect(screen.queryByText("Внешняя встреча")).toBeNull();

        const create = vi.spyOn(bookingsApi, "create");
        const form = screen.getByRole("form");
        fireEvent.submit(form);
        await nextTick();
        expect(form.textContent).toContain("Сохраняем");
        await vi.advanceTimersByTimeAsync(650);

        expect(form.textContent).toContain("Время занято с 16:30 до 17:00");
        expect(screen.getByText("Внешняя встреча")).toBeTruthy();
        expect(input(/Название встречи/).value).toBe("Демо");
        expect(input("Начало").value).toBe("16:00");
        expect(input("Окончание").value).toBe("17:00");
        expect(form.textContent).toContain("28 февраля");
        expect(button("Забронировать").disabled).toBe(true);

        enterValue("Окончание", "16:30");
        await nextTick();
        fireEvent.submit(form);
        fireEvent.submit(form);
        await vi.advanceTimersByTimeAsync(650);
        expect(create).toHaveBeenCalledTimes(2);
        expect(screen.getByText("Переговорная забронирована")).toBeTruthy();
        expect(screen.getAllByRole("article")).toHaveLength(5);
        expect(input(/Название встречи/).value).toBe("");
    });

    it("при устаревшей версии встречи не перезаписывает чужие изменения и оставляет черновик", async () => {
        render();
        await vi.advanceTimersByTimeAsync(250);
        fireEvent.click(
            button("Редактировать «Дизайн-ревью» с 11:30 до 12:30")
        );
        await nextTick();
        enterValue(/Название встречи/, "Обзор прототипа");
        vi.spyOn(bookingsApi, "update").mockRejectedValueOnce(
            bookingApiError(409, "Бронь уже изменили в другой вкладке.", true)
        );
        fireEvent.submit(screen.getByRole("form"));
        await vi.advanceTimersByTimeAsync(300);

        expect(screen.getByRole("form").textContent).toContain(
            "форму новой брони"
        );
        expect(input(/Название встречи/).value).toBe("Обзор прототипа");
        expect(input("Начало").value).toBe("11:30");
        expect(button("Забронировать").disabled).toBe(true);
    });

    it("после ошибки записи позволяет обновить день, не сбрасывая название", async () => {
        render();
        await vi.advanceTimersByTimeAsync(250);
        enterValue(/Название встречи/, "Планёрка");
        vi.spyOn(bookingsApi, "create").mockRejectedValueOnce(
            bookingApiError(0, "Нет сети")
        );
        fireEvent.submit(screen.getByRole("form"));
        await vi.advanceTimersByTimeAsync(0);
        expect(screen.getByText("Нет сети")).toBeTruthy();
        fireEvent.click(button("Обновить расписание"));
        await vi.advanceTimersByTimeAsync(250);

        expect(screen.queryByText("Нет сети")).toBeNull();
        expect(input(/Название встречи/).value).toBe("Планёрка");
        expect(button("Забронировать").disabled).toBe(false);
    });

    it("оставляет последний выбранный день при запоздалом ответе", async () => {
        vi.spyOn(bookingsApi, "list").mockImplementationOnce(async () => {
            await new Promise((resolve) => setTimeout(resolve, 500));
            return [
                { id: "old", date: "2028-02-28", start: "15:00", end: "16:00" },
            ];
        });
        render();
        fireEvent.click(button("Следующая неделя"));
        await vi.advanceTimersByTimeAsync(250);
        expect(
            screen.getByText("На этот день пока нет бронирований")
        ).toBeTruthy();

        await vi.advanceTimersByTimeAsync(300);
        expect(screen.queryAllByRole("article")).toHaveLength(0);
        expect(screen.getByRole("form").textContent).toContain("6 марта");
    });

    it("не даёт забронировать прошлую дату и убирает прошедшие часы без перезагрузки", async () => {
        vi.setSystemTime(new Date(2028, 1, 28, 17, 29, 59));
        render();
        await vi.advanceTimersByTimeAsync(250);
        expect(button("Забронировать").disabled).toBe(false);
        await vi.advanceTimersByTimeAsync(1200);
        expect(button("Забронировать").disabled).toBe(true);
        expect(
            screen.getByText(/Свободного времени на этот день нет/)
        ).toBeTruthy();

        fireEvent.click(button("Предыдущая неделя"));
        await vi.advanceTimersByTimeAsync(250);
        expect(
            screen.queryByRole("button", { name: /Выбрать время/ })
        ).toBeNull();
        expect(screen.getByRole("form").textContent).toContain("будущую дату");
        expect(button("Забронировать").disabled).toBe(true);
    });
});
