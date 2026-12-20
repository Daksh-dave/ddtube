import { useState, useRef, useEffect, useCallback } from 'react'
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  RotateCw,
  MoreVertical,
  Maximize2,
  Minimize2,
  Repeat,
  Gauge,
  SlidersHorizontal,
  Check,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { SPEED_PRESETS, formatDuration, formatPlaybackRate } from '../utils/videoPlayback'

const SEEK_STEP_SECONDS = 10

const VideoStageOverlay = ({
  variant = 'player',
  playing,
  currentTime = 0,
  duration = 0,
  bufferedEnd = 0,
  isHovered = false,
  isAudioLive = false,
  playbackRate = 1,
  onPlaybackRateChange,
  availablePixelRates = [],
  pixelRate,
  onPixelRateChange,
  isLooping = false,
  onToggleLoop,
  onTogglePlay,
  onToggleMute,
  onSeekBy,
  onSeekTo,
  onToggleFullscreen,
  isFullscreen = false,
  pausedByUser = false,
}) => {
  const stageRef = useRef(null)
  const scrubberRef = useRef(null)
  const singleTapTimerRef = useRef(null)
  const lastTapRef = useRef({ time: 0, zone: null })
  const streakRef = useRef({ active: false, side: null, total: 0, timer: null })

  const [menuState, setMenuState] = useState({ open: false, anchor: 'top' })
  const [seekFeedback, setSeekFeedback] = useState(null)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [scrubHover, setScrubHover] = useState(null)
  const [bottomPeek, setBottomPeek] = useState(false)

  const isTweet = variant === 'tweet'
  const menuOpen = menuState.open && !(isTweet && !isHovered && playing)

  useEffect(() => {
    const streak = streakRef.current
    return () => {
      if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current)
      if (streak.timer) window.clearTimeout(streak.timer)
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const handleKey = (e) => {
      if (e.key === 'Escape') setMenuState((prev) => ({ ...prev, open: false }))
    }
    const handleOutside = (e) => {
      if (stageRef.current && !stageRef.current.contains(e.target)) {
        setMenuState((prev) => ({ ...prev, open: false }))
      }
    }
    window.addEventListener('keydown', handleKey)
    window.addEventListener('pointerdown', handleOutside)
    return () => {
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('pointerdown', handleOutside)
    }
  }, [menuOpen])

  const triggerSeekWithFeedback = useCallback(
    (delta) => {
      onSeekBy?.(delta)
      const side = delta < 0 ? 'left' : 'right'
      if (streakRef.current.timer) window.clearTimeout(streakRef.current.timer)

      const sameSide = streakRef.current.active && streakRef.current.side === side
      const nextTotal = sameSide ? streakRef.current.total + delta : delta
      streakRef.current.active = true
      streakRef.current.side = side
      streakRef.current.total = nextTotal

      setSeekFeedback({ side, seconds: Math.abs(nextTotal), key: Date.now() })

      streakRef.current.timer = window.setTimeout(() => {
        streakRef.current.active = false
        streakRef.current.side = null
        streakRef.current.total = 0
        setSeekFeedback(null)
      }, 780)
    },
    [onSeekBy]
  )

  const handleStageClick = (e) => {
    if (menuOpen) {
      setMenuState((prev) => ({ ...prev, open: false }))
      return
    }

    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5
    const zone = ratio <= 0.42 ? 'left' : ratio >= 0.58 ? 'right' : 'center'
    const now = Date.now()

    // Continue an active rapid double-tap streak immediately on tap 3+
    if (
      zone !== 'center' &&
      streakRef.current.active &&
      streakRef.current.side === zone &&
      now - lastTapRef.current.time < 650
    ) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current)
        singleTapTimerRef.current = null
      }
      lastTapRef.current = { time: now, zone }
      triggerSeekWithFeedback(zone === 'left' ? -SEEK_STEP_SECONDS : SEEK_STEP_SECONDS)
      return
    }

    const isDoubleTap =
      zone !== 'center' &&
      lastTapRef.current.zone === zone &&
      now - lastTapRef.current.time < 270

    if (isDoubleTap) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current)
        singleTapTimerRef.current = null
      }
      lastTapRef.current = { time: now, zone }
      triggerSeekWithFeedback(zone === 'left' ? -SEEK_STEP_SECONDS : SEEK_STEP_SECONDS)
      return
    }

    lastTapRef.current = { time: now, zone }
    if (singleTapTimerRef.current) window.clearTimeout(singleTapTimerRef.current)

    // Center clicks toggle play/pause immediately; edge clicks wait briefly for double-tap
    const delay = zone === 'center' ? 0 : 210
    if (delay === 0) {
      onTogglePlay?.()
    } else {
      singleTapTimerRef.current = window.setTimeout(() => {
        singleTapTimerRef.current = null
        onTogglePlay?.()
      }, delay)
    }
  }

  const handleStageKeyDown = (e) => {
    if (e.target !== e.currentTarget) return
    const key = e.key.toLowerCase()
    if (e.key === ' ' || key === 'k') {
      e.preventDefault()
      onTogglePlay?.()
    } else if (e.key === 'ArrowLeft' || key === 'j') {
      e.preventDefault()
      triggerSeekWithFeedback(-SEEK_STEP_SECONDS)
    } else if (e.key === 'ArrowRight' || key === 'l') {
      e.preventDefault()
      triggerSeekWithFeedback(SEEK_STEP_SECONDS)
    } else if (key === 'm') {
      e.preventDefault()
      onToggleMute?.(e)
    } else if (key === 'f' && onToggleFullscreen) {
      e.preventDefault()
      onToggleFullscreen()
    }
  }

  const computeTimeFromPointer = (clientX) => {
    const el = scrubberRef.current
    if (!el || !Number.isFinite(duration) || duration <= 0) return 0
    const rect = el.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)))
    return ratio * duration
  }

  const handleScrubPointerDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setIsScrubbing(true)
    const targetTime = computeTimeFromPointer(e.clientX)
    setScrubHover({ time: targetTime, pct: duration > 0 ? (targetTime / duration) * 100 : 0 })
    onSeekTo?.(targetTime)
  }

  const handleScrubPointerMove = (e) => {
    const targetTime = computeTimeFromPointer(e.clientX)
    const pct = duration > 0 ? (targetTime / duration) * 100 : 0
    setScrubHover({ time: targetTime, pct })
    if (isScrubbing) {
      onSeekTo?.(targetTime)
    }
  }

  const handleScrubPointerUp = (e) => {
    e.stopPropagation()
    setIsScrubbing(false)
  }

  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0
  const safeCurrent = Math.min(safeDuration || currentTime, Math.max(0, currentTime))
  const progressPct = safeDuration > 0 ? Math.min(100, (safeCurrent / safeDuration) * 100) : 0
  const bufferedPct = safeDuration > 0 ? Math.min(100, (Math.max(0, bufferedEnd) / safeDuration) * 100) : 0

  // Time duration panel: disappears when playing, appears when paused/tapped (or while scrubbing / peeking bottom bar on Watch Player)
  const isPanelVisible = isTweet
    ? !playing && (pausedByUser || isHovered || isScrubbing || (menuOpen && menuState.anchor === 'bottom'))
    : !playing || isScrubbing || bottomPeek || (menuOpen && menuState.anchor === 'bottom')

  // Top-right Audio + YouTube menu trigger visibility (hover on TweetCard, or when panel hidden on Player)
  const showTopRightControls =
    (menuOpen && menuState.anchor === 'top') || (!isPanelVisible && isHovered)

  const renderMenu = (positionClass) => (
    <div
      role="menu"
      aria-label="Video playback options"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className={`absolute ${positionClass} z-30 w-60 rounded-2xl bg-[#1a1410]/95 text-[#f0ead2] border border-white/15 backdrop-blur-xl shadow-[0_20px_48px_rgba(0,0,0,0.6)] p-2 text-[12px]`}
    >
      {/* Quick 10s Rewind / Forward */}
      <div className="grid grid-cols-2 gap-1.5 mb-1.5">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            triggerSeekWithFeedback(-SEEK_STEP_SECONDS)
            setMenuState((prev) => ({ ...prev, open: false }))
          }}
          className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-[#adc178] hover:text-[#2c221d] font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>-10s</span>
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            triggerSeekWithFeedback(SEEK_STEP_SECONDS)
            setMenuState((prev) => ({ ...prev, open: false }))
          }}
          className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/8 hover:bg-[#adc178] hover:text-[#2c221d] font-semibold transition-colors cursor-pointer"
        >
          <RotateCw size={13} aria-hidden="true" />
          <span>+10s</span>
        </button>
      </div>

      {/* Sound + Loop */}
      <div className="space-y-1 pb-1.5 mb-1.5 border-b border-white/10">
        {typeof onToggleMute === 'function' && (
          <button
            type="button"
            role="menuitem"
            onClick={(e) => {
              onToggleMute(e)
            }}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              {isAudioLive ? (
                <Volume2 size={14} className="text-[#adc178]" aria-hidden="true" />
              ) : (
                <VolumeX size={14} className="text-[#d4cab0]" aria-hidden="true" />
              )}
              <span>Audio</span>
            </span>
            <span className="text-[11px] font-semibold text-[#adc178]">
              {isAudioLive ? 'On' : 'Muted'}
            </span>
          </button>
        )}

        {typeof onToggleLoop === 'function' && (
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={isLooping}
            onClick={() => onToggleLoop()}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 font-medium">
              <Repeat size={14} className={isLooping ? 'text-[#adc178]' : 'text-[#d4cab0]'} aria-hidden="true" />
              <span>Loop Video</span>
            </span>
            {isLooping && <Check size={13} className="text-[#adc178]" aria-hidden="true" />}
          </button>
        )}
      </div>

      {/* Playback Speed */}
      {typeof onPlaybackRateChange === 'function' && (
        <div className="px-2 py-1">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d4cab0]/80 mb-1.5">
            <span className="inline-flex items-center gap-1">
              <Gauge size={11} className="text-[#adc178]" aria-hidden="true" />
              Speed
            </span>
            <span className="font-mono text-[#adc178]">{formatPlaybackRate(playbackRate)}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {SPEED_PRESETS.map((preset) => {
              const active = Math.abs(playbackRate - preset) < 0.02
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onPlaybackRateChange(preset)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#adc178] text-[#2c221d]'
                      : 'bg-white/10 text-[#f0ead2] hover:bg-white/20'
                  }`}
                >
                  {preset}x
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Pixel Rate / Quality (when available) */}
      {availablePixelRates.length > 0 && typeof onPixelRateChange === 'function' && (
        <div className="px-2 pt-1.5 mt-1 border-t border-white/10">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d4cab0]/80 mb-1.5">
            <span className="inline-flex items-center gap-1">
              <SlidersHorizontal size={11} className="text-[#adc178]" aria-hidden="true" />
              Quality
            </span>
            <span className="font-mono text-[#adc178]">{pixelRate}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {availablePixelRates.map((rate) => {
              const active = pixelRate === rate
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onPixelRateChange(rate)}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#adc178] text-[#2c221d]'
                      : 'bg-white/10 text-[#f0ead2] hover:bg-white/20'
                  }`}
                >
                  {rate}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div ref={stageRef} className="absolute inset-0 z-10 pointer-events-none select-none">
      {/* Full-bleed accessible tap & double-tap surface */}
      <button
        type="button"
        onClick={handleStageClick}
        onKeyDown={handleStageKeyDown}
        aria-label={
          playing
            ? 'Pause video (double-tap left or right to seek 10 seconds)'
            : 'Play video (double-tap left or right to seek 10 seconds)'
        }
        className="pointer-events-auto video-stage-touch absolute inset-0 z-[1] w-full h-full bg-transparent border-0 p-0 m-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#adc178]"
      />

      {/* Double-tap Left / Right Seek Ripple Indicator */}
      {seekFeedback && (
        <div
          key={seekFeedback.key}
          aria-live="polite"
          className={`pointer-events-none absolute inset-y-0 z-[5] w-[46%] flex flex-col items-center justify-center gap-1.5 text-[#f8f4e6] animate-seek-ripple ${
            seekFeedback.side === 'left'
              ? 'left-0 rounded-r-full bg-gradient-to-r from-[#120d0a]/75 via-[#120d0a]/45 to-transparent'
              : 'right-0 rounded-l-full bg-gradient-to-l from-[#120d0a]/75 via-[#120d0a]/45 to-transparent'
          }`}
        >
          <span className="w-11 h-11 rounded-full bg-[#adc178]/90 text-[#2c221d] flex items-center justify-center shadow-lg">
            {seekFeedback.side === 'left' ? (
              <ChevronsLeft size={22} aria-hidden="true" />
            ) : (
              <ChevronsRight size={22} aria-hidden="true" />
            )}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#1a1410]/85 border border-white/15 text-[12px] font-bold tabular-nums">
            {seekFeedback.side === 'left' ? `-${seekFeedback.seconds}s` : `+${seekFeedback.seconds}s`}
          </span>
        </div>
      )}

      {/* Top-Right Hover Controls (Audio Toggle + YouTube Menu; NO Play/Pause Button) */}
      {showTopRightControls && (
        <div
          className="pointer-events-auto absolute top-2.5 right-2.5 z-20 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {typeof onToggleMute === 'function' && (
            <button
              type="button"
              onClick={onToggleMute}
              aria-pressed={isAudioLive}
              aria-label={isAudioLive ? 'Mute video audio' : 'Unmute video audio'}
              title={isAudioLive ? 'Mute audio (M)' : 'Unmute audio (M)'}
              className={`h-8 px-2.5 rounded-full border backdrop-blur-md flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-colors shadow-md ${
                isAudioLive
                  ? 'bg-[#adc178] text-[#2c221d] border-[#dde5b6]'
                  : 'bg-[#1a1410]/80 text-[#f0ead2] border-white/15 hover:text-[#adc178]'
              }`}
            >
              {isAudioLive ? <Volume2 size={14} aria-hidden="true" /> : <VolumeX size={14} aria-hidden="true" />}
              <span className="hidden sm:inline">{isAudioLive ? 'Sound' : 'Muted'}</span>
            </button>
          )}

          <div className="relative">
            <button
              type="button"
              onClick={() =>
                setMenuState((prev) => ({
                  open: !(prev.open && prev.anchor === 'top'),
                  anchor: 'top',
                }))
              }
              aria-haspopup="menu"
              aria-expanded={menuOpen && menuState.anchor === 'top'}
              aria-label="More playback options"
              title="Seek 10s, Speed & Audio Menu"
              className="w-8 h-8 rounded-full border border-white/15 bg-[#1a1410]/80 text-[#f0ead2] hover:text-[#adc178] backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors shadow-md"
            >
              <MoreVertical size={15} aria-hidden="true" />
            </button>
            {menuOpen && menuState.anchor === 'top' && renderMenu('top-full right-0 mt-2')}
          </div>
        </div>
      )}

      {/* Bottom Hover-Peek Zone for Watch Player so desktop users can scrub without pausing */}
      {!isTweet && playing && (
        <div
          onMouseEnter={() => setBottomPeek(true)}
          onMouseLeave={() => setBottomPeek(false)}
          className="pointer-events-auto absolute inset-x-0 bottom-0 h-14 z-[6]"
          aria-hidden="true"
        />
      )}

      {/* Modern Frosted Time Duration & Scrubber Panel (Disappears on Play, Appears on Tap/Pause) */}
      <div
        onMouseEnter={() => !isTweet && setBottomPeek(true)}
        onMouseLeave={() => !isTweet && setBottomPeek(false)}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-20 pt-8 bg-gradient-to-t from-[#120d0a]/90 via-[#120d0a]/40 to-transparent transition-[opacity,transform] duration-250 ease-out ${
          isPanelVisible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <div className="mx-2 sm:mx-2.5 mb-2 sm:mb-2.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-2xl bg-[#1c1511]/88 backdrop-blur-md border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.48)]">
          {/* Interactive Progress Scrubber */}
          <div
            ref={scrubberRef}
            role="slider"
            tabIndex={isPanelVisible ? 0 : -1}
            aria-label="Seek video timeline"
            aria-valuemin={0}
            aria-valuemax={Math.round(safeDuration)}
            aria-valuenow={Math.round(safeCurrent)}
            aria-valuetext={`${formatDuration(safeCurrent)} of ${formatDuration(safeDuration)}`}
            onPointerDown={handleScrubPointerDown}
            onPointerMove={handleScrubPointerMove}
            onPointerLeave={() => !isScrubbing && setScrubHover(null)}
            onPointerUp={handleScrubPointerUp}
            onPointerCancel={handleScrubPointerUp}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault()
                triggerSeekWithFeedback(-5)
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                triggerSeekWithFeedback(5)
              }
            }}
            className="relative h-5 flex items-center cursor-pointer group/scrub touch-none"
          >
            {scrubHover && safeDuration > 0 && (
              <span
                style={{ left: `${Math.min(94, Math.max(6, scrubHover.pct))}%` }}
                className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded-md bg-[#14100d]/95 border border-white/15 text-[#f8f4e6] font-mono text-[10px] font-semibold tabular-nums shadow-md pointer-events-none"
              >
                {formatDuration(scrubHover.time)}
              </span>
            )}

            <div className="relative w-full h-1.5 group-hover/scrub:h-2 rounded-full bg-white/20 overflow-hidden transition-[height] duration-150">
              <div
                className="absolute inset-y-0 left-0 bg-white/25 rounded-full"
                style={{ width: `${bufferedPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#adc178] to-[#dde5b6]"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <span
              style={{ left: `${progressPct}%` }}
              className="absolute -translate-x-1/2 w-3 h-3 rounded-full bg-[#dde5b6] ring-2 ring-[#adc178] shadow-md scale-0 group-hover/scrub:scale-100 transition-transform duration-150 pointer-events-none"
            />
          </div>

          {/* Bottom Controls & Modern Duration Readout */}
          <div className="flex items-center justify-between gap-1.5 sm:gap-2 mt-0.5">
            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
              {/* Show Play/Pause in bottom bar ONLY on Watch Player (never on TweetCard) */}
              {!isTweet && (
                <button
                  type="button"
                  onClick={() => onTogglePlay?.()}
                  aria-label={playing ? 'Pause video' : 'Play video'}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#adc178] text-[#2c221d] hover:bg-[#c0d291] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                >
                  {playing ? (
                    <Pause size={12} aria-hidden="true" />
                  ) : (
                    <Play size={12} fill="currentColor" className="ml-0.5" aria-hidden="true" />
                  )}
                </button>
              )}

              {/* Quick -10s / +10s Pill Buttons */}
              <div className="inline-flex items-center gap-0.5 rounded-full bg-white/8 p-0.5 border border-white/10 shrink-0">
                <button
                  type="button"
                  onClick={() => triggerSeekWithFeedback(-SEEK_STEP_SECONDS)}
                  aria-label="Rewind 10 seconds"
                  title="Rewind 10s (J / Double-tap left)"
                  className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-semibold text-[#f0ead2] hover:bg-[#adc178] hover:text-[#2c221d] transition-colors cursor-pointer tabular-nums"
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  <span>10</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerSeekWithFeedback(SEEK_STEP_SECONDS)}
                  aria-label="Forward 10 seconds"
                  title="Forward 10s (L / Double-tap right)"
                  className="inline-flex items-center gap-0.5 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-semibold text-[#f0ead2] hover:bg-[#adc178] hover:text-[#2c221d] transition-colors cursor-pointer tabular-nums"
                >
                  <span>10</span>
                  <RotateCw size={11} aria-hidden="true" />
                </button>
              </div>

              {/* Modern Duration Readout Pill */}
              <div className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-white/8 border border-white/10 font-mono text-[10px] sm:text-[12px] tabular-nums whitespace-nowrap shrink-0">
                <span
                  aria-hidden="true"
                  className={`hidden sm:inline-block w-1.5 h-1.5 rounded-full shrink-0 ${
                    playing ? 'bg-[#adc178] animate-pulse' : 'bg-[#a98467]'
                  }`}
                />
                <span className="font-semibold text-[#f8f4e6]">{formatDuration(safeCurrent)}</span>
                <span className="text-[#d4cab0]/50">/</span>
                <span className="text-[#d4cab0]/85">{formatDuration(safeDuration)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {typeof onToggleMute === 'function' && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-pressed={isAudioLive}
                  aria-label={isAudioLive ? 'Mute audio' : 'Unmute audio'}
                  className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center cursor-pointer transition-colors ${
                    isAudioLive
                      ? 'bg-[#adc178] text-[#2c221d] border-[#dde5b6]'
                      : 'bg-white/10 text-[#f0ead2] border-white/15 hover:text-[#adc178]'
                  }`}
                >
                  {isAudioLive ? (
                    <Volume2 size={12} aria-hidden="true" />
                  ) : (
                    <VolumeX size={12} aria-hidden="true" />
                  )}
                </button>
              )}

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setMenuState((prev) => ({
                      open: !(prev.open && prev.anchor === 'bottom'),
                      anchor: 'bottom',
                    }))
                  }
                  aria-haspopup="menu"
                  aria-expanded={menuOpen && menuState.anchor === 'bottom'}
                  aria-label="Open player menu"
                  title="Playback menu"
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/10 border border-white/15 text-[#f0ead2] hover:text-[#adc178] flex items-center justify-center cursor-pointer transition-colors"
                >
                  <MoreVertical size={12} aria-hidden="true" />
                </button>
                {menuOpen && menuState.anchor === 'bottom' && renderMenu('bottom-full right-0 mb-2')}
              </div>

              {typeof onToggleFullscreen === 'function' && (
                <button
                  type="button"
                  onClick={onToggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  title={isFullscreen ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/10 border border-white/15 text-[#f0ead2] hover:text-[#adc178] flex items-center justify-center cursor-pointer transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 size={12} aria-hidden="true" />
                  ) : (
                    <Maximize2 size={12} aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default VideoStageOverlay
