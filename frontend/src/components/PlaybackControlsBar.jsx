import { Gauge, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react'
import {
  PIXEL_RATES,
  SPEED_MIN,
  SPEED_MAX,
  SPEED_STEP,
  SPEED_PRESETS,
  formatPlaybackRate,
} from '../utils/videoPlayback'

const PlaybackControlsBar = ({
  pixelRate,
  onPixelRateChange,
  availablePixelRates = PIXEL_RATES,
  playbackSpeed,
  onPlaybackSpeedChange,
  isMuted,
  onToggleMute,
}) => {
  const ratesToRender =
    availablePixelRates.length > 0 ? availablePixelRates : ['HD']

  return (
    <div className="px-4 py-3 bg-[var(--stage-surface)] border-t border-white/10 text-[#f0ead2] flex flex-wrap items-center justify-between gap-3">
      {/* Pixel Rate / Resolution Control */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#d4cab0]">
          <SlidersHorizontal size={13} className="text-[var(--highlight)]" aria-hidden="true" />
          Pixel Rate
        </span>

        <div
          className="inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-full border bg-[#1b1511] border-white/15"
          role="group"
          aria-label="Video pixel rate"
        >
          {ratesToRender.map((rate) => {
            const isSelected = rate === 'HD' || pixelRate === rate
            const isDisabled = rate === 'HD'
            return (
              <button
                key={rate}
                type="button"
                disabled={isDisabled}
                onClick={() => !isDisabled && onPixelRateChange(rate)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tabular-nums transition-colors ${
                  isDisabled
                    ? 'text-[#d4cab0]/80 cursor-default'
                    : isSelected
                    ? 'bg-[var(--highlight)] text-[#2c221d] shadow-xs cursor-pointer'
                    : 'text-[#d4cab0] hover:text-[#f8f4e6] cursor-pointer'
                }`}
              >
                {rate}
              </button>
            )
          })}
        </div>
      </div>

      {/* Audio + Playback Speed Control (0.5x – 2.0x) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {typeof onToggleMute === 'function' && (
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={isMuted ? 'Unmute video audio' : 'Mute video audio'}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
              isMuted
                ? 'bg-[#1b1511] text-[#d4cab0] border-white/15 hover:text-[#f8f4e6]'
                : 'bg-[var(--highlight)] text-[#2c221d] border-[var(--highlight-deep)]'
            }`}
          >
            {isMuted ? (
              <VolumeX size={13} aria-hidden="true" />
            ) : (
              <Volume2 size={13} aria-hidden="true" />
            )}
            <span>{isMuted ? 'Muted' : 'Sound'}</span>
          </button>
        )}

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#d4cab0]">
          <Gauge size={13} className="text-[var(--highlight)]" aria-hidden="true" />
          Speed
        </span>

        <input
          type="range"
          min={SPEED_MIN}
          max={SPEED_MAX}
          step={SPEED_STEP}
          value={playbackSpeed}
          onChange={(e) => onPlaybackSpeedChange(parseFloat(e.target.value))}
          aria-label="Video playback speed from 0.5x to 2.0x"
          className="w-24 sm:w-28 accent-[#adc178] cursor-pointer"
        />

        <span className="min-w-[44px] text-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold tabular-nums bg-[#adc178] text-[#2c221d]">
          {formatPlaybackRate(playbackSpeed)}
        </span>

        <div className="hidden sm:flex items-center gap-1" role="group" aria-label="Speed presets">
          {SPEED_PRESETS.map((preset) => {
            const active = Math.abs(playbackSpeed - preset) < 0.02
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onPlaybackSpeedChange(preset)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/20 text-[#f8f4e6] border border-[#adc178]/60'
                    : 'text-[#d4cab0]/80 hover:text-[#f8f4e6] hover:bg-white/10'
                }`}
              >
                {preset}x
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default PlaybackControlsBar
