import { onMounted, onUnmounted, ref } from "vue";

export function useClock() {
    const now = ref(new Date());
    let timer: number;

    function update() {
        window.clearTimeout(timer);
        now.value = new Date();
        const milliseconds =
            now.value.getSeconds() * 1000 + now.value.getMilliseconds();
        timer = window.setTimeout(update, 60_000 - milliseconds + 1);
    }

    onMounted(() => {
        update();
        document.addEventListener("visibilitychange", update);
    });

    onUnmounted(() => {
        window.clearTimeout(timer);
        document.removeEventListener("visibilitychange", update);
    });

    return now;
}
