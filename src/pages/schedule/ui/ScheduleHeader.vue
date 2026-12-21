<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { CircleHelp, Clock3, X } from "@lucide/vue";
import { formatTime } from "@/shared/lib/date";

defineOptions({ name: "ScheduleHeader" });

const props = defineProps<{ now: Date }>();
const rulesDialog = useTemplateRef<HTMLDialogElement>("rulesDialog");
const clock = computed(() =>
    formatTime(props.now.getHours() * 60 + props.now.getMinutes())
);
</script>

<template>
    <header class="topbar">
        <div class="container header-content">
            <div class="brand">
                <img src="/roomly.svg" width="38" height="38" alt="" />
                Roomly
            </div>
            <h1>Бронирование переговорной</h1>
            <div class="clock" title="Местное время">
                <Clock3 :size="17" /> {{ clock }}
            </div>
            <button
                class="help"
                type="button"
                aria-label="Правила бронирования"
                @click="rulesDialog?.showModal()"
            >
                <CircleHelp :size="19" />
                <span>Правила</span>
            </button>
        </div>
    </header>

    <dialog
        ref="rulesDialog"
        aria-labelledby="rules-title"
        @click.self="rulesDialog?.close()"
    >
        <div class="modal">
            <button
                type="button"
                class="icon-button close"
                aria-label="Закрыть"
                @click="rulesDialog?.close()"
            >
                <X :size="19" />
            </button>
            <h2 id="rules-title">Правила бронирования</h2>
            <ul>
                <li>
                    Переговорная доступна с 09:00 до 18:00 по местному времени.
                </li>
                <li>Встреча может длиться от 30 минут до 2 часов.</li>
                <li>
                    Выбирайте свободное время в будущем. Начать можно ровно в
                    момент окончания другой встречи.
                </li>
            </ul>
            <p>
                Нажмите на свободный участок расписания или задайте время в
                форме с точностью до минуты.
            </p>
            <button type="button" class="primary" @click="rulesDialog?.close()">
                Понятно
            </button>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
@use "@/shared/styles/breakpoints" as screen;

.topbar {
    background: white;
    border-bottom: 1px solid var(--border);
}

.header-content,
.brand,
.clock,
.help {
    display: flex;
    align-items: center;
}

.header-content {
    gap: 24px;
    height: 74px;
}

.brand {
    gap: 7px;
    font-size: 25px;
    font-weight: 800;
    letter-spacing: -1.2px;
}

.brand img {
    margin-left: -3px;
}

h1 {
    padding: 3px 0 3px 24px;
    font-size: 15px;
    font-weight: 630;
    color: #55596e;
    letter-spacing: -0.25px;
    border-left: 1px solid #dedfe9;
}

.clock {
    gap: 7px;
    margin-left: auto;
    font-size: 15px;
    font-weight: 710;
    font-variant-numeric: tabular-nums;
}

.clock svg {
    color: var(--muted);
}

.help {
    gap: 7px;
    min-height: 38px;
    font-size: 14px;
    font-weight: 650;
    color: var(--muted);
}

.help:hover {
    color: var(--accent);
}

.close {
    position: absolute;
    top: 16px;
    right: 16px;
}

@media (width <= screen.$tablet) {
    .header-content {
        gap: 17px;
        height: 60px;
    }

    h1 {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
    }

    .brand {
        font-size: 22px;
    }

    .brand img {
        width: 33px;
        height: 33px;
    }

    .clock,
    .help {
        gap: 5px;
        font-size: 13px;
    }

    .help {
        justify-content: center;
    }
}

@media (width <= screen.$small-mobile) {
    .help span {
        display: none;
    }
}
</style>
