import { formatTime } from "@/shared/lib/date";
import { MIN_DURATION, type Interval, type BookingTime } from "./booking";

const STEP = 30;
const DEFAULT_DURATION = 60;

function timeWithin(start: number, limit: number): BookingTime {
    const end = Math.min(start + DEFAULT_DURATION, limit);
    return { start: formatTime(start), end: formatTime(end) };
}

export function suggestTime(interval: Interval) {
    const nextHalfHour = Math.ceil(interval.start / STEP) * STEP;
    const start =
        nextHalfHour + MIN_DURATION <= interval.end
            ? nextHalfHour
            : interval.start;
    return timeWithin(start, interval.end);
}

export function timeSlots(intervals: Interval[]) {
    const slots = [];
    for (const interval of intervals) {
        for (
            let start = interval.start;
            start + MIN_DURATION <= interval.end;
            start += STEP
        ) {
            const remaining = interval.end - start;
            slots.push({
                start,
                height: remaining < STEP + MIN_DURATION ? remaining : STEP,
                time: timeWithin(start, interval.end),
            });
        }
    }
    return slots;
}
