import gsap from 'gsap'
import { nextTick, watch, type Ref, type WatchSource } from 'vue'

/** Hormati preferensi sistem: pengguna yang memilih "kurangi gerakan" tidak dianimasikan. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Transisi masuk halaman: blok bertanda `data-reveal` muncul bertahap. */
export function routeEnter(el: Element, done: () => void) {
  if (prefersReducedMotion()) {
    done()
    return
  }
  const root = el as HTMLElement
  const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
  if (targets.length === 0) {
    gsap.fromTo(
      root,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.4,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        onComplete: done,
      },
    )
    return
  }
  gsap.set(targets, { opacity: 0, y: 16 })
  gsap.to(targets, {
    opacity: 1,
    y: 0,
    duration: 0.55,
    stagger: 0.065,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    onComplete: done,
  })
}

/** Transisi keluar halaman: cepat dan tenang agar perpindahan terasa mulus. */
export function routeLeave(el: Element, done: () => void) {
  if (prefersReducedMotion()) {
    done()
    return
  }
  gsap.to(el, {
    opacity: 0,
    y: -6,
    duration: 0.16,
    ease: 'power1.in',
    clearProps: 'transform,opacity',
    onComplete: done,
  })
}

/**
 * Animasi baris daftar/tabel setelah data selesai dimuat.
 * `source` dipantau; setiap kali berubah, anak langsung dari `container` muncul bertahap.
 */
export function useRowReveal(
  container: Ref<HTMLElement | null>,
  source: WatchSource<unknown>,
  selector = ':scope > *',
) {
  watch(
    source,
    async () => {
      await nextTick()
      const el = container.value
      if (!el || prefersReducedMotion()) return
      const rows = Array.from(el.querySelectorAll<HTMLElement>(selector))
      if (rows.length === 0) return
      gsap.fromTo(
        rows,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.035,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          overwrite: 'auto',
        },
      )
    },
    { flush: 'post' },
  )
}

/**
 * Animasi blok yang baru muncul setelah status siap (mis. selesai memuat data).
 * Elemen ditandai `[data-appear]`.
 */
export function useAppearOnReady(
  root: Ref<HTMLElement | null>,
  ready: WatchSource<boolean>,
  selector = '[data-appear]',
) {
  watch(
    ready,
    async (isReady) => {
      if (!isReady) return
      await nextTick()
      if (!root.value || prefersReducedMotion()) return
      const els = Array.from(root.value.querySelectorAll<HTMLElement>(selector))
      if (els.length === 0) return
      gsap.fromTo(
        els,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        },
      )
    },
    { flush: 'post' },
  )
}

/**
 * Interaksi hover & tekan global (delegasi event di document):
 * - tombol `.btn`: mengecil saat ditekan, memantul lembut saat dilepas;
 * - `[data-row]`: bergeser 4px saat disorot;
 * - `[data-nav-link]`: indeks nomor bergeser mengikuti hover;
 * - `[data-logo]`: logo miring & membesar sedikit saat disorot.
 */
export function installGlobalMotion(): () => void {
  if (typeof document === 'undefined' || prefersReducedMotion()) return () => {}

  let pressed: HTMLElement | null = null

  const onPointerDown = (e: PointerEvent) => {
    const target = (e.target as Element | null)?.closest<HTMLElement>('.btn')
    if (!target || (target as HTMLButtonElement).disabled) return
    pressed = target
    gsap.to(target, { scale: 0.96, duration: 0.12, ease: 'power2.out', overwrite: 'auto' })
  }

  const releaseButton = () => {
    const target = pressed
    pressed = null
    if (!target) return
    gsap.to(target, { scale: 1, duration: 0.38, ease: 'elastic.out(1, 0.55)', overwrite: 'auto' })
  }

  const onPointerOver = (e: PointerEvent) => {
    const target = e.target as Element | null
    if (!target) return
    const related = e.relatedTarget as Node | null

    const row = target.closest<HTMLElement>('[data-row]')
    if (row && !row.contains(related)) {
      gsap.to(row, { x: 4, duration: 0.24, ease: 'power2.out', overwrite: 'auto' })
    }

    const nav = target.closest<HTMLElement>('[data-nav-link]')
    if (nav && !nav.contains(related)) {
      const index = nav.querySelector<HTMLElement>('[data-nav-index]')
      if (index) gsap.to(index, { x: 3, duration: 0.2, ease: 'power2.out', overwrite: 'auto' })
    }

    const logo = target.closest<HTMLElement>('[data-logo]')
    if (logo && !logo.contains(related)) {
      gsap.to(logo, { rotation: 10, scale: 1.08, duration: 0.45, ease: 'back.out(2.2)', overwrite: 'auto' })
    }
  }

  const onPointerOut = (e: PointerEvent) => {
    const target = e.target as Element | null
    if (!target) return
    const related = e.relatedTarget as Node | null

    const row = target.closest<HTMLElement>('[data-row]')
    if (row && !row.contains(related)) {
      gsap.to(row, { x: 0, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })
    }

    const nav = target.closest<HTMLElement>('[data-nav-link]')
    if (nav && !nav.contains(related)) {
      const index = nav.querySelector<HTMLElement>('[data-nav-index]')
      if (index) gsap.to(index, { x: 0, duration: 0.24, ease: 'power2.out', overwrite: 'auto' })
    }

    const logo = target.closest<HTMLElement>('[data-logo]')
    if (logo && !logo.contains(related)) {
      gsap.to(logo, { rotation: 0, scale: 1, duration: 0.36, ease: 'power2.out', overwrite: 'auto' })
    }
  }

  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('pointerup', releaseButton)
  document.addEventListener('pointercancel', releaseButton)
  document.addEventListener('pointerover', onPointerOver)
  document.addEventListener('pointerout', onPointerOut)

  return () => {
    document.removeEventListener('pointerdown', onPointerDown)
    document.removeEventListener('pointerup', releaseButton)
    document.removeEventListener('pointercancel', releaseButton)
    document.removeEventListener('pointerover', onPointerOver)
    document.removeEventListener('pointerout', onPointerOut)
  }
}
