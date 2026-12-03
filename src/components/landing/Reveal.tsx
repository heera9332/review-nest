'use client'

import React, { useEffect, useRef, useState } from 'react'

interface RevealProps {
  children: React.ReactNode
  className?: string
  delayMs?: number
  direction?: 'up' | 'none'
}

/**
 * Lightweight IntersectionObserver scroll-reveal wrapper.
 * Falls back to immediately visible when reduced motion is preferred
 * or IntersectionObserver is unavailable.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
  direction = 'up',
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true)
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -36px 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const translateClass =
    direction === 'up'
      ? visible
        ? 'translate-y-0 opacity-100'
        : 'translate-y-4 opacity-0'
      : visible
        ? 'opacity-100'
        : 'opacity-0'

  return (
    <div
      ref={ref}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform] ${translateClass} ${className}`}
    >
      {children}
    </div>
  )
}
