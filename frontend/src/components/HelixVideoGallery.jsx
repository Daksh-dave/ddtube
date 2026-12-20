import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react'
import VideoCard from './VideoCard'

const clamp = (val, min, max) => Math.min(max, Math.max(min, val))

const HelixVideoGallery = ({ videos = [] }) => {
  const runwayRef = useRef(null)
  const stageRef = useRef(null)
  const backdropRef = useRef(null)
  const cardRefs = useRef([])
  const ringRefs = useRef([])

  const [hoveredIdx, setHoveredIdx] = useState(null)
  const [activeIndex, setActiveIndex] = useState(0)

  const hoveredIdxRef = useRef(null)
  const targetProgressRef = useRef(0)
  const smoothProgressRef = useRef(0)
  const hoverMixRef = useRef([])
  const stageHoverMixRef = useRef(0)
  const lastReportedActiveRef = useRef(0)
  const dragStateRef = useRef({ active: false, startX: 0, startScrollY: 0, moved: false })

  const count = videos.length

  const updateHovered = (idx) => {
    hoveredIdxRef.current = idx
    setHoveredIdx(idx)
  }

  useEffect(() => {
    hoverMixRef.current = videos.map(() => 0)
    cardRefs.current.length = videos.length
    hoveredIdxRef.current = null
    stageHoverMixRef.current = 0
    lastReportedActiveRef.current = -1

    const runway = runwayRef.current
    const stage = stageRef.current
    if (runway && stage) {
      const rect = runway.getBoundingClientRect()
      const scrollable = Math.max(1, runway.offsetHeight - stage.offsetHeight)
      const p = clamp(-rect.top / scrollable, 0, 1)
      targetProgressRef.current = p
      smoothProgressRef.current = p
    } else {
      targetProgressRef.current = 0
      smoothProgressRef.current = 0
    }
  }, [videos])

  useEffect(() => {
    if (count === 0) return

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const computeScrollProgress = () => {
      const runway = runwayRef.current
      const stage = stageRef.current
      if (!runway || !stage) return
      const rect = runway.getBoundingClientRect()
      const scrollable = Math.max(1, runway.offsetHeight - stage.offsetHeight)
      const p = clamp(-rect.top / scrollable, 0, 1)
      targetProgressRef.current = p
    }

    computeScrollProgress()
    window.addEventListener('scroll', computeScrollProgress, { passive: true })
    window.addEventListener('resize', computeScrollProgress, { passive: true })

    let frameId = 0
    let lastTime = performance.now()

    const updateCards = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now

      const targetP = targetProgressRef.current
      if (prefersReduced) {
        smoothProgressRef.current = targetP
      } else {
        const orbitEase = 1 - Math.exp(-9.5 * dt)
        smoothProgressRef.current += (targetP - smoothProgressRef.current) * orbitEase
      }

      const stageW = stageRef.current?.clientWidth || 1000
      const isCompact = stageW < 640
      const isMedium = stageW >= 640 && stageW < 1024

      const radiusX = isCompact
        ? Math.max(118, stageW * 0.33)
        : isMedium
        ? Math.min(270, stageW * 0.34)
        : Math.min(355, stageW * 0.33)
      const radiusZ = isCompact ? 160 : isMedium ? 225 : 285
      const arcLift = isCompact ? 72 : isMedium ? 98 : 116
      const spiralPitch = isCompact ? 14 : 18

      // Clean circular spacing: full 360° ring for <= 8 cards; 8 slots per turn for larger sets
      const angleStep =
        count === 1
          ? 0
          : count === 2
          ? Math.PI * 0.72
          : (Math.PI * 2) / Math.min(count, 8)

      const maxIdx = Math.max(0, count - 1)
      const activeFloat = smoothProgressRef.current * maxIdx
      const roundedActive = Math.round(activeFloat)

      if (roundedActive !== lastReportedActiveRef.current) {
        lastReportedActiveRef.current = roundedActive
        setActiveIndex(roundedActive)
      }

      // Spin orbital guide rings smoothly with scroll + gentle ambient drift
      const ambientSeconds = prefersReduced ? 0 : now * 0.001
      ringRefs.current.forEach((ringEl, rIdx) => {
        if (!ringEl) return
        const scrollDeg = smoothProgressRef.current * (rIdx % 2 === 0 ? 360 : -270)
        const ambientDeg = ambientSeconds * (rIdx % 2 === 0 ? 6 : -4.5)
        const deg = scrollDeg + ambientDeg + rIdx * 32
        ringEl.style.transform = `translate(-50%, -50%) rotateX(74deg) rotateZ(${deg.toFixed(2)}deg)`
      })

      const hoverEase = 1 - Math.exp(-14 * dt)
      const anyHovered = hoveredIdxRef.current !== null && hoveredIdxRef.current < count
      const targetStageHover = anyHovered ? 1 : 0
      stageHoverMixRef.current = prefersReduced
        ? targetStageHover
        : stageHoverMixRef.current + (targetStageHover - stageHoverMixRef.current) * hoverEase
      const stageHoverMix = stageHoverMixRef.current

      if (backdropRef.current) {
        backdropRef.current.style.opacity = stageHoverMix.toFixed(3)
        backdropRef.current.style.visibility = stageHoverMix > 0.01 ? 'visible' : 'hidden'
      }

      for (let i = 0; i < count; i++) {
        const el = cardRefs.current[i]
        if (!el) continue

        const isHovered = hoveredIdxRef.current === i
        const targetHover = isHovered ? 1 : 0
        const prevHover = hoverMixRef.current[i] || 0
        const nextHover = prefersReduced
          ? targetHover
          : prevHover + (targetHover - prevHover) * hoverEase
        hoverMixRef.current[i] = nextHover

        const rel = i - activeFloat
        const theta = rel * angleStep

        // Fade out cards beyond one full circular turn when count > 8 so turns never collide
        const distFade =
          count > 8 ? clamp(1 - Math.max(0, Math.abs(rel) - 3.15) / 0.95, 0, 1) : 1

        // Tilted 3D circular orbit: front card centered at y=0, rear cards arch gracefully overhead
        const circularY = ((Math.cos(theta) - 1) * 0.5) * arcLift
        const helixOffsetY = count > 8 ? -rel * spiralPitch : 0
        const floatY = prefersReduced ? 0 : Math.sin(ambientSeconds * 1.4 + i * 0.9) * 2.5
        const yRaw = circularY + helixOffsetY + floatY

        const x = Math.sin(theta) * radiusX
        const z = Math.cos(theta) * radiusZ

        // Depth factor: 1 at front (+Z), 0 at back (-Z)
        const depthNorm = (Math.cos(theta) + 1) / 2
        const baseScale = count === 1 ? 1.02 : 0.68 + 0.32 * depthNorm
        const baseOpacity = (count === 1 ? 1 : 0.48 + 0.52 * depthNorm) * distFade
        const baseRotY = -Math.sin(theta) * 24
        const baseRotZ = Math.sin(theta) * 3.2

        // When any card is hovered, smoothly dim non-selected cards and bring hovered card strictly on top
        const backgroundDim = 1 - stageHoverMix * 0.62 * (1 - nextHover)
        const dimmedOpacity = baseOpacity * backgroundDim
        const opacity = dimmedOpacity + nextHover * (1 - dimmedOpacity)

        const scale = baseScale + nextHover * (1.08 - baseScale)
        const rotY = baseRotY * (1 - nextHover)
        const rotZ = baseRotZ * (1 - nextHover)
        const targetHoverZ = Math.min(300, Math.max(200, z + 110))
        const finalZ = z + nextHover * (targetHoverZ - z)
        const finalX = x * (1 - nextHover * 0.14)
        const finalY = yRaw * (1 - nextHover * 0.2)

        const baseBlur = Math.max(0, (0.42 - depthNorm) * 1.6)
        const hoverDimBlur = stageHoverMix * (1 - nextHover) * 1.4
        const blurPx = isHovered || nextHover > 0.25 ? 0 : baseBlur + hoverDimBlur

        // Keep non-selected cards below backdrop (zIndex 5000) and selected card above everything (zIndex >= 10000)
        const zIndex = isHovered
          ? 11000
          : nextHover > 0.02
          ? 10000 + Math.round(nextHover * 500)
          : Math.round(z + 400)

        el.style.transform = `translate3d(calc(-50% + ${finalX.toFixed(1)}px), calc(-50% + ${finalY.toFixed(1)}px), ${finalZ.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(3)})`
        el.style.opacity = opacity.toFixed(3)
        el.style.zIndex = String(zIndex)
        el.style.filter = blurPx > 0.12 ? `blur(${blurPx.toFixed(1)}px)` : 'none'
        el.style.pointerEvents = distFade < 0.12 ? 'none' : 'auto'
        el.style.visibility = distFade <= 0.01 ? 'hidden' : 'visible'
      }

      frameId = requestAnimationFrame(updateCards)
    }

    frameId = requestAnimationFrame(updateCards)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('scroll', computeScrollProgress)
      window.removeEventListener('resize', computeScrollProgress)
    }
  }, [count])

  const scrollToCardIndex = (targetIdx) => {
    const runway = runwayRef.current
    const stage = stageRef.current
    if (!runway || !stage || count <= 1) return

    const clamped = clamp(targetIdx, 0, count - 1)
    const ratio = clamped / (count - 1)
    const scrollable = Math.max(1, runway.offsetHeight - stage.offsetHeight)
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY
    const targetScrollY = runwayTop + ratio * scrollable

    window.scrollTo({
      top: targetScrollY,
      behavior: 'smooth',
    })
  }

  const handleStagePointerDown = (e) => {
    if (e.button !== 0 || count <= 1) return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollY: window.scrollY,
      moved: false,
    }
  }

  const handleStagePointerMove = (e) => {
    const drag = dragStateRef.current
    if (!drag.active) return
    const dx = e.clientX - drag.startX
    if (Math.abs(dx) > 6) {
      drag.moved = true
    }
    if (!drag.moved) return
    const runway = runwayRef.current
    const stage = stageRef.current
    if (!runway || !stage) return
    const scrollable = Math.max(1, runway.offsetHeight - stage.offsetHeight)
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY
    const deltaScroll = (-dx / 380) * (scrollable / Math.max(1, count - 1)) * 2.2
    const nextY = clamp(drag.startScrollY + deltaScroll, runwayTop, runwayTop + scrollable)
    window.scrollTo({ top: nextY, behavior: 'instant' })
  }

  const handleStagePointerUp = () => {
    if (!dragStateRef.current.active) return
    const wasMoved = dragStateRef.current.moved
    dragStateRef.current.active = false
    if (wasMoved) {
      window.setTimeout(() => {
        dragStateRef.current.moved = false
      }, 40)
    }
  }

  const handleStageClickCapture = (e) => {
    if (dragStateRef.current.moved) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  const runwayHeightVh = count <= 1 ? 85 : Math.min(520, Math.max(210, count * 28))
  const safeActiveIndex = count > 0 ? clamp(activeIndex, 0, count - 1) : 0
  const safeHoveredIdx = hoveredIdx !== null && hoveredIdx < count ? hoveredIdx : null

  return (
    <div
      ref={runwayRef}
      style={{ height: `${runwayHeightVh}vh` }}
      className="relative"
    >
      <div
        ref={stageRef}
        className="sticky top-14 sm:top-16 h-[calc(100vh-3.5rem)] sm:h-[calc(100vh-4rem)] min-h-[540px] max-h-[820px] flex flex-col justify-between overflow-hidden rounded-[26px] border border-[var(--hairline)] bg-[var(--surface-elevated)]/70 backdrop-blur-sm px-4 sm:px-6 py-5 shadow-[var(--card-shadow)]"
      >
        {/* Top HUD Bar */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)] text-[12px] font-semibold text-[var(--fg-muted)]">
            <Sparkles size={13} className="text-[var(--highlight-deep)]" aria-hidden="true" />
            <span>Scroll or drag to orbit · Hover any card to bring it forward</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--hairline)] text-[12px] font-mono font-semibold text-[var(--fg-muted)] tabular-nums">
              {String(safeActiveIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={() => scrollToCardIndex(safeActiveIndex - 1)}
              disabled={safeActiveIndex <= 0}
              aria-label="Previous card in orbit"
              className="w-8 h-8 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--fg)] flex items-center justify-center hover:bg-[var(--surface-sage)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToCardIndex(safeActiveIndex + 1)}
              disabled={safeActiveIndex >= count - 1}
              aria-label="Next card in orbit"
              className="w-8 h-8 rounded-full border border-[var(--hairline-strong)] bg-[var(--surface)] text-[var(--fg)] flex items-center justify-center hover:bg-[var(--surface-sage)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 3D Circular Orbit Stage */}
        <div
          className="relative z-20 flex-1 w-full select-none cursor-grab active:cursor-grabbing"
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onPointerLeave={handleStagePointerUp}
          onClickCapture={handleStageClickCapture}
          style={{
            perspective: '1350px',
            perspectiveOrigin: '50% 48%',
          }}
        >
          {/* Decorative Circular Orbital Rings */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
            {[
              { top: '42%', width: 'min(88vw, 840px)', height: 'min(88vw, 840px)', border: 'dashed' },
              { top: '50%', width: 'min(74vw, 680px)', height: 'min(74vw, 680px)', border: 'solid' },
              { top: '58%', width: 'min(58vw, 500px)', height: 'min(58vw, 500px)', border: 'dashed' },
            ].map((ring, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  ringRefs.current[idx] = el
                }}
                style={{
                  left: '50%',
                  top: ring.top,
                  width: ring.width,
                  height: ring.height,
                  borderStyle: ring.border,
                  transform: 'translate(-50%, -50%) rotateX(74deg)',
                }}
                className="absolute rounded-full border border-[var(--terracotta)]/30"
              />
            ))}

            {/* Vertical Orbit Axis Glow */}
            <div
              className="absolute left-1/2 top-6 bottom-6 w-[2px] -translate-x-1/2"
              style={{
                background:
                  'linear-gradient(to bottom, transparent, var(--terracotta), var(--highlight), transparent)',
                opacity: 0.35,
              }}
            />
          </div>

          {/* Hover Dimming Backdrop (sits above non-selected cards, below hovered/selected card) */}
          <div
            ref={backdropRef}
            aria-hidden="true"
            style={{
              zIndex: 5000,
              opacity: 0,
              visibility: 'hidden',
              background:
                'radial-gradient(circle at 50% 48%, rgba(28, 21, 16, 0.42) 0%, rgba(16, 12, 9, 0.72) 100%)',
              backdropFilter: 'blur(2.5px)',
            }}
            className="absolute -inset-x-6 -top-24 -bottom-16 pointer-events-none rounded-[26px]"
          />

          {/* Orbiting Video Cards */}
          {videos.map((video, idx) => {
            const isHovered = safeHoveredIdx === idx
            return (
              <div
                key={video._id}
                ref={(el) => {
                  cardRefs.current[idx] = el
                }}
                onMouseEnter={() => updateHovered(idx)}
                onMouseLeave={() => updateHovered(hoveredIdxRef.current === idx ? null : hoveredIdxRef.current)}
                onFocus={() => updateHovered(idx)}
                onBlur={(e) => {
                  if (e.currentTarget.contains(e.relatedTarget)) return
                  updateHovered(hoveredIdxRef.current === idx ? null : hoveredIdxRef.current)
                }}
                className="absolute left-1/2 top-1/2 w-[230px] sm:w-[270px] lg:w-[292px] will-change-transform"
              >
                <VideoCard video={video} isElevated={isHovered} disableHoverLift />
              </div>
            )
          })}
        </div>

        {/* Bottom Circular Orbit Dots */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 pt-2">
          {videos.map((video, idx) => {
            const isActive = idx === safeActiveIndex
            return (
              <button
                key={video._id}
                type="button"
                onClick={() => scrollToCardIndex(idx)}
                aria-label={`Jump to ${video.title}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  isActive
                    ? 'w-7 bg-[var(--highlight-deep)]'
                    : 'w-2 bg-[var(--hairline-strong)] hover:bg-[var(--terracotta)]'
                }`}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default HelixVideoGallery
