export { bookingsApi, type BookingsApi } from "./api/bookings";
export {
    bookingApiError,
    isBookingApiError,
    type BookingApiError,
} from "./api/errors";
export {
    CLOSING,
    OPENING,
    MIN_DURATION,
    MAX_DURATION,
    freeIntervals,
    validateBooking,
    type Booking,
    type BookingDraft,
    type BookingTime,
    type Interval,
} from "./model/booking";
export { suggestTime, timeSlots } from "./model/suggestions";
