<script setup lang="ts">
import { Clock3, MapPin, Users } from "@lucide/vue";
import { CLOSING, OPENING } from "@/entities/booking";
import { formatTime } from "@/shared/lib/date";
import roomImage from "../assets/orbit.svg";

defineOptions({ name: "RoomDetails" });
</script>

<template>
    <img class="room-image" :src="roomImage" width="800" height="340" alt="" />
    <div class="room-info">
        <h2>Переговорная «Орбита»</h2>
        <ul class="amenities">
            <li><MapPin :size="16" /> 4 этаж</li>
            <li><Users :size="16" /> 8 мест</li>
            <li>
                <Clock3 :size="16" /> {{ formatTime(OPENING) }} –
                {{ formatTime(CLOSING) }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

.room-image {
    display: block;
    width: 100%;
    height: auto;
}

.room-info {
    padding: 20px 24px 21px;
}

.room-info h2 {
    font-size: 22px;
    letter-spacing: -0.7px;
}

.amenities,
.amenities li {
    display: flex;
    align-items: center;
}

.amenities {
    flex-wrap: wrap;
    gap: 18px;
    padding: 0;
    margin: 12px 0 0;
    font-size: 13px;
    font-weight: 610;
    font-variant-numeric: tabular-nums;
    color: var(--muted);
    list-style: none;
}

.amenities li {
    gap: 6px;
}

@media (width <= screen.$tablet) {
    .room-image {
        max-height: 200px;
        object-fit: cover;
    }
}

@media (width <= screen.$mobile) {
    .room-info {
        padding: 16px;
    }

    .room-info h2 {
        font-size: 20px;
    }

    .amenities {
        gap: 12px;
        font-size: 12px;
    }

    .amenities li {
        gap: 4px;
    }
}

@media (width <= screen.$small-mobile) {
    .amenities {
        gap: 8px;
    }
}
</style>
