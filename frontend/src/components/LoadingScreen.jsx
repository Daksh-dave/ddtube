import { useEffect, useState } from 'react'

const STATUS_MESSAGES = [
  'Warming cathode ray tube…',
  'Calibrating retro broadcast signal…',
  'Aligning 3D tornado video helix…',
  'Ready to stream',
]

const LoadingScreen = ({ onComplete }) => {
  const [progress, setProgress] = useState(0)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = prefersReduced ? 450 : 1850
    let startTime = null
    let frameId = 0
    let exitTimer = 0

    const tick = (timestamp) => {
      if (startTime === null) startTime = timestamp
      const elapsed = timestamp - startTime
      const ratio = Math.min(elapsed / duration, 1)
      // Ease out cubic for natural warm-up feel
      const eased = 1 - Math.pow(1 - ratio, 3)
      const nextPct = Math.round(eased * 100)
      setProgress(nextPct)

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        setExiting(true)
        exitTimer = window.setTimeout(() => {
          onComplete?.()
        }, prefersReduced ? 120 : 420)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frameId)
      window.clearTimeout(exitTimer)
    }
  }, [onComplete])

  const handleSkip = () => {
    setExiting(true)
    window.setTimeout(() => {
      onComplete?.()
    }, 220)
  }

  const statusIdx =
    progress < 30 ? 0 : progress < 65 ? 1 : progress < 95 ? 2 : 3

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading DDtube"
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center px-6 bg-[#1b1511] text-[#f0ead2] transition-all duration-500 ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Warm organic CRT phosphor ambient glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(173, 193, 120, 0.16) 0%, rgba(169, 132, 103, 0.08) 38%, rgba(27, 21, 17, 0.98) 76%)',
        }}
      />

      {/* Precision top ruler */}
      <div className="absolute top-0 inset-x-0 ruler-ticks-dark opacity-60" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[420px] flex flex-col items-center text-center">
        {/* Mini Retro CRT Tube Loader */}
        <div className="relative mb-8">
          {/* Vintage antennas */}
          <div className="flex justify-center items-end gap-12 -mb-1" aria-hidden="true">
            <span className="w-0.5 h-8 bg-gradient-to-t from-[#a98467] to-[#f0ead2]/80 -rotate-[26deg] origin-bottom rounded-full" />
            <span className="w-0.5 h-8 bg-gradient-to-t from-[#a98467] to-[#f0ead2]/80 rotate-[26deg] origin-bottom rounded-full" />
          </div>

          {/* Outer wooden/bakelite mini TV shell */}
          <div
            className="w-44 h-32 rounded-[24px] p-2.5 border border-[#a98467]/45 relative"
            style={{
              background: 'linear-gradient(145deg, #4b392f 0%, #2a1f19 100%)',
              boxShadow:
                '0 22px 50px -12px rgba(0, 0, 0, 0.75), inset 0 1px 1px rgba(240, 234, 210, 0.2)',
            }}
          >
            {/* CRT screen glass */}
            <div className="w-full h-full rounded-[16px] bg-[#120e0b] border border-black/80 relative overflow-hidden flex items-center justify-center">
              {/* Scanlines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none opacity-45 crt-scanlines"
              />

              {/* Phosphor beam expansion on warm-up */}
              <div
                aria-hidden="true"
                className="absolute inset-x-3 h-[2px] bg-[#adc178] blur-[1px] transition-all duration-300"
                style={{
                  opacity: progress < 18 ? 0.95 : 0.15,
                  transform: `scaleX(${Math.min(1, progress / 20)})`,
                }}
              />

              {/* Glowing center mark */}
              <div
                className="relative z-10 flex flex-col items-center gap-1.5 transition-all duration-300"
                style={{
                  opacity: Math.max(0.25, progress / 100),
                  transform: `scale(${0.84 + (progress / 100) * 0.16})`,
                }}
              >
                <div className="w-11 h-11 rounded-2xl bg-[#adc178] text-[#1e1814] flex items-center justify-center shadow-[0_0_24px_rgba(173,193,120,0.45)]">
                  <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
                    <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.45" />
                    <path d="M8.2 6.8L13.5 10L8.2 13.2V6.8Z" fill="currentColor" />
                  </svg>
                </div>
                <span className="text-[10px] font-mono tracking-[0.2em] uppercase text-[#dde5b6]">
                  CH 01 · LIVE
                </span>
              </div>

              {/* Glass reflection */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 42%)',
                }}
              />
            </div>

            {/* Power LED */}
            <span
              aria-hidden="true"
              className="absolute bottom-2 right-3 w-2 h-2 rounded-full bg-[#adc178] shadow-[0_0_8px_#adc178]"
            />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-[-0.035em] text-[#f8f4e6] mb-1.5">
          DDtube <span className="text-[#adc178]">Studio</span>
        </h1>
        <p className="text-[13px] font-medium text-[#d4cab0] mb-6 min-h-[20px]">
          {STATUS_MESSAGES[statusIdx]}
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-[#2b221c] border border-[#a98467]/30 rounded-full p-1 shadow-inner mb-3">
          <div
            className="h-2 rounded-full transition-[width] duration-75 ease-out"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #a98467 0%, #adc178 60%, #dde5b6 100%)',
              boxShadow: '0 0 14px rgba(173, 193, 120, 0.5)',
            }}
          />
        </div>

        <div className="w-full flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.14em] text-[#a98467] tabular-nums">
          <span>Signal Sync</span>
          <span className="text-[#dde5b6] font-semibold">{String(progress).padStart(2, '0')}%</span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="mt-7 px-4 py-1.5 rounded-full text-[12px] font-semibold text-[#d4cab0] hover:text-[#f8f4e6] border border-white/10 hover:border-[#adc178]/50 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          Skip intro
        </button>
      </div>
    </div>
  )
}

export default LoadingScreen
