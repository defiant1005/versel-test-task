<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import { Trash2 } from "@lucide/vue";
import type { Booking } from "@/entities/booking";
import { fullDate } from "@/shared/lib/date";

defineOptions({ name: "DeleteBookingDialog" });

defineProps<{
    booking: Booking;
    pending: boolean;
    error: string;
}>();
const emit = defineEmits<{
    confirm: [];
    close: [];
}>();

const dialog = useTemplateRef<HTMLDialogElement>("dialog");

onMounted(() => {
    dialog.value?.showModal();
});
</script>

<template>
    <dialog
        ref="dialog"
        aria-labelledby="delete-title"
        @cancel="pending && $event.preventDefault()"
        @close="emit('close')"
    >
        <div class="modal">
            <h2 id="delete-title">Удалить бронь?</h2>
            <p>
                «{{ booking.title || "Без названия" }}»<br />
                {{ fullDate(booking.date) }}, {{ booking.start }} –
                {{ booking.end }}
            </p>
            <p v-if="error" class="notice" role="alert">{{ error }}</p>
            <div class="modal-actions">
                <button
                    type="button"
                    autofocus
                    class="secondary"
                    :disabled="pending"
                    @click="dialog?.close()"
                >
                    {{ error ? "Закрыть" : "Отмена" }}
                </button>
                <button
                    v-if="!error"
                    type="button"
                    class="primary danger"
                    :disabled="pending"
                    @click="emit('confirm')"
                >
                    <Trash2 :size="16" /> {{ pending ? "Удаляем…" : "Удалить" }}
                </button>
            </div>
        </div>
    </dialog>
</template>

<style scoped lang="scss">
.modal-actions {
    display: flex;
    gap: 12px;
    align-items: center;
    justify-content: end;
}

.danger {
    background: var(--danger);

    &:enabled:hover {
        background: #a12036;
    }
}
</style>
