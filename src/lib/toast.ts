import { reactive } from 'vue'
import { errorMessage } from './ui'

export type ToastType = 'success' | 'error' | 'info' | 'confirm'

export interface ToastItem {
  id: number
  type: ToastType
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  busy?: boolean
  onConfirm?: () => void | Promise<void>
  timer?: ReturnType<typeof setTimeout>
}

/** Daftar toast global (dirender oleh `ToastHost` di App.vue). */
export const toasts = reactive<ToastItem[]>([])

let nextId = 1

function push(item: Omit<ToastItem, 'id'>, durationMs: number): number {
  const id = nextId++
  const entry: ToastItem = { ...item, id }
  toasts.push(entry)
  if (durationMs > 0) {
    entry.timer = setTimeout(() => dismissToast(id), durationMs)
  }
  return id
}

export function dismissToast(id: number): void {
  const index = toasts.findIndex((t) => t.id === id)
  if (index === -1) return
  const [removed] = toasts.splice(index, 1)
  if (removed?.timer) clearTimeout(removed.timer)
}

export function toastSuccess(message: string): number {
  return push({ type: 'success', message }, 4000)
}

export function toastError(message: string): number {
  return push({ type: 'error', message }, 6000)
}

export function toastInfo(message: string): number {
  return push({ type: 'info', message }, 4000)
}

export interface ConfirmToastOptions {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void | Promise<void>
}

/** Konfirmasi aksi (mis. hapus) memakai toast dengan tombol, bukan `window.confirm`. */
export function toastConfirm(options: ConfirmToastOptions): number {
  return push(
    {
      type: 'confirm',
      title: options.title,
      message: options.message ?? '',
      confirmLabel: options.confirmLabel ?? 'Ya, hapus',
      cancelLabel: options.cancelLabel ?? 'Batal',
      onConfirm: options.onConfirm,
    },
    0,
  )
}

/** Dijalankan oleh tombol konfirmasi di ToastHost. */
export async function runToastConfirm(item: ToastItem): Promise<void> {
  if (!item.onConfirm || item.busy) return
  item.busy = true
  try {
    await item.onConfirm()
    dismissToast(item.id)
  } catch (err) {
    dismissToast(item.id)
    toastError(errorMessage(err))
  }
}
