function pad(value: number): string {
    return String(value).padStart(2, "0");
}

export function toMinutes(time: string): number {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
        return NaN;
    }
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
}

export function formatTime(minutes: number): string {
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function localDateKey(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, "0");
    return `${year}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function isDateKey(date: string): boolean {
    return (
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        !date.startsWith("0000") &&
        localDateKey(new Date(`${date}T12:00`)) === date
    );
}

export function shiftDay(date: string, offset: number): string {
    const day = new Date(`${date}T12:00`);
    day.setDate(day.getDate() + offset);
    return localDateKey(day);
}

export function formatDay(
    date: string,
    options: Intl.DateTimeFormatOptions
): string {
    return new Date(`${date}T12:00`).toLocaleDateString("ru-RU", options);
}

export function fullDate(date: string): string {
    return formatDay(date, { day: "numeric", month: "long", year: "numeric" });
}
