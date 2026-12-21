export interface BookingApiError extends Error {
    readonly status: number;
    readonly stale: boolean;
}

export function bookingApiError(
    status: number,
    message: string,
    stale = false
): BookingApiError {
    return Object.assign(new Error(message), {
        name: "BookingApiError",
        status,
        stale,
    });
}

export function isBookingApiError(error: unknown): error is BookingApiError {
    return (
        error instanceof Error &&
        error.name === "BookingApiError" &&
        "status" in error &&
        typeof error.status === "number" &&
        "stale" in error &&
        typeof error.stale === "boolean"
    );
}
