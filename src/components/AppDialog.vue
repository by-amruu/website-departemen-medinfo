<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import gsap from 'gsap'
import { prefersReducedMotion } from '@/lib/motion'

const props = withDefaults(
  defineProps<{
    open: boolean
    eyebrow?: string
    title: string
    description?: string
    icon?: string
    wide?: boolean
  }>(),
  {
    eyebrow: 'Formulir',
    icon: '+',
    wide: false,
  },
)

const emit = defineEmits<{ (e: 'update:open', value: boolean): void }>()

const panelRef = ref<HTMLElement | null>(null)

const widthClass = computed(() => (props.wide ? 'max-w-2xl' : 'max-w-lg'))

function close() {
  emit('update:open', false)
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    close()
  }
}

watch(
  () => props.open,
  async (open) => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = open ? 'hidden' : ''
    }
    if (open) {
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      const firstField =
        panelRef.value?.querySelector<HTMLElement>('form input:not([type="hidden"]), form select, form textarea') ??
        panelRef.value?.querySelector<HTMLElement>('input, select, textarea')
      firstField?.focus({ preventScroll: true })
    } else {
      window.removeEventListener('keydown', onKeydown)
    }
  },
)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})

function onEnter(el: Element, done: () => void) {
  const overlay = el as HTMLElement
  const panel = overlay.querySelector<HTMLElement>('[data-dialog-panel]')
  const body = overlay.querySelector<HTMLElement>('[data-dialog-body]')
  if (!panel || prefersReducedMotion()) {
    done()
    return
  }
  const tl = gsap.timeline({ onComplete: done })
  tl.fromTo(overlay, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'power1.out' }).fromTo(
    panel,
    { opacity: 0, y: 22, scale: 0.965 },
    { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform' },
    0.02,
  )
  if (body) {
    tl.fromTo(
      body,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', clearProps: 'transform,opacity' },
      0.12,
    )
  }
}

function onLeave(el: Element, done: () => void) {
  const overlay = el as HTMLElement
  const panel = overlay.querySelector<HTMLElement>('[data-dialog-panel]')
  if (!panel || prefersReducedMotion()) {
    done()
    return
  }
  gsap.to(panel, { opacity: 0, y: 10, scale: 0.98, duration: 0.16, ease: 'power1.in' })
  gsap.to(overlay, { opacity: 0, duration: 0.18, ease: 'power1.in', onComplete: done })
}
</script>

<template>
  <Teleport to="body">
    <Transition :css="false" @enter="onEnter" @leave="onLeave">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 py-8 sm:items-center"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        @click.self="close"
      >
        <div
          ref="panelRef"
          data-dialog-panel
          class="my-auto w-full border border-ink border-t-[5px] border-t-navy bg-paper"
          :class="widthClass"
        >
          <div class="flex items-start gap-4 p-6 pb-4">
            <span
              class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-navy font-mono text-sm font-semibold text-white"
              aria-hidden="true"
            >
              {{ icon }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="eyebrow eyebrow-navy">{{ eyebrow }}</p>
              <h2 class="mt-1 text-xl font-semibold leading-tight tracking-tight text-ink">{{ title }}</h2>
              <p v-if="description" class="mt-1.5 text-sm leading-relaxed text-ink-soft">{{ description }}</p>
            </div>
            <button
              type="button"
              class="btn btn-quiet btn-sm -mr-1 -mt-1 px-2"
              aria-label="Tutup formulir"
              @click="close"
            >
              ×
            </button>
          </div>
          <div data-dialog-body class="px-6 pb-6">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
