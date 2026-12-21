import { describe, expect, it } from "vitest";
import { suggestTime, timeSlots } from "@/entities/booking";

describe("Свободные интервалы на шкале", () => {
    it("не округляет выбранное начало, даже если исходная подсказка округлена", () => {
        const interval = { start: 601, end: 661 };
        expect(suggestTime(interval).start).toBe("10:30");
        expect(timeSlots([interval]).map((slot) => slot.time)).toEqual([
            { start: "10:01", end: "11:01" },
            { start: "10:31", end: "11:01" },
        ]);
    });

    it("не отбрасывает свободные полчаса между двумя встречами", () => {
        const interval = { start: 613, end: 643 };
        expect(suggestTime(interval)).toEqual({ start: "10:13", end: "10:43" });
        expect(timeSlots([interval])).toHaveLength(1);
    });
});
