export const SPEED_MIN = 0.5
export const SPEED_MAX = 2.0
export const SPEED_STEP = 0.05
export const SPEED_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 2]
export const PIXEL_RATES = ['180p', '240p', '360p', '480p', '540p', '720p', '1080p']

export const formatDuration = (seconds) => {
  if (!seconds && seconds !== 0) return '0:00'
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export const clampPlaybackRate = (value) => {
  const num = Number(value)
  if (!Number.isFinite(num)) return 1
  const clamped = Math.min(SPEED_MAX, Math.max(SPEED_MIN, num))
  return Math.round(clamped * 100) / 100
}

export const formatPlaybackRate = (rate) => {
  const safe = clampPlaybackRate(rate)
  return Number.isInteger(safe) ? `${safe}.0x` : `${safe}x`
}

export const getAvailablePixelRates = (video) => {
  if (!video?.streams) return []
  return PIXEL_RATES
}

const STREAM_BUCKET_ORDER = {
  '180p': ['360p', '720p', '1080p'],
  '240p': ['360p', '720p', '1080p'],
  '360p': ['360p', '720p', '1080p'],
  '480p': ['720p', '360p', '1080p'],
  '540p': ['720p', '1080p', '360p'],
  '720p': ['720p', '1080p', '360p'],
  '1080p': ['1080p', '720p', '360p'],
}

export const resolveStreamUrl = (video, preferredRate = '720p') => {
  if (!video) return ''
  const streams = video.streams
  if (streams) {
    if (streams[preferredRate]) return streams[preferredRate]
    const order = STREAM_BUCKET_ORDER[preferredRate] || ['720p', '1080p', '360p']
    for (const rate of order) {
      if (streams[rate]) return streams[rate]
    }
  }
  return video.video || video.videoFile || video.videoUrl || ''
}

export const getPixelRenderFilter = (pixelRate) => {
  switch (pixelRate) {
    case '180p':
      return 'blur(1.5px)'
    case '240p':
      return 'blur(0.85px)'
    case '480p':
      return 'blur(0.45px)'
    case '540p':
      return 'blur(0.2px)'
    default:
      return 'none'
  }
}

/**
 * Synchronize video/audio element mute, volume, speed, and paired-track playback.
 * When `hasPairedAudio` is false, audio lives on the `<video>` element itself.
 */
export const syncMediaAudio = ({
  videoEl,
  audioEl,
  hasPairedAudio,
  shouldPlayAudio,
  videoVolume = 0.85,
  audioVolume = 0.65,
  playbackRate,
  syncVideoMuteToAudio = false,
}) => {
  if (videoEl) {
    if (playbackRate !== undefined) videoEl.playbackRate = playbackRate
    const muteVideo = syncVideoMuteToAudio ? !shouldPlayAudio : hasPairedAudio || !shouldPlayAudio
    videoEl.muted = muteVideo
    if (!muteVideo && videoEl.volume === 0) {
      videoEl.volume = videoVolume
    }
  }
  if (audioEl) {
    if (playbackRate !== undefined) audioEl.playbackRate = playbackRate
    const muteAudio = !hasPairedAudio || !shouldPlayAudio
    audioEl.muted = muteAudio
    audioEl.volume = audioVolume
    if (muteAudio) {
      audioEl.pause()
    } else if (!videoEl || !videoEl.paused) {
      return audioEl.play()
    }
  }
  return Promise.resolve()
}

export const seekMediaTo = (videoEl, audioEl, targetSeconds, { hasPairedAudio = false } = {}) => {
  if (!videoEl) return 0
  const rawDuration = videoEl.duration
  const maxTime = Number.isFinite(rawDuration) && rawDuration > 0 ? rawDuration : Infinity
  const nextTime = Math.max(0, Math.min(maxTime, Number(targetSeconds) || 0))
  videoEl.currentTime = nextTime

  if (hasPairedAudio && audioEl) {
    const audioDur = audioEl.duration
    if (Number.isFinite(audioDur) && audioDur > 0) {
      audioEl.currentTime = nextTime % audioDur
    } else {
      audioEl.currentTime = nextTime
    }
  }
  return nextTime
}

export const seekMediaBy = (videoEl, audioEl, deltaSeconds, options = {}) => {
  if (!videoEl) return 0
  return seekMediaTo(videoEl, audioEl, (videoEl.currentTime || 0) + deltaSeconds, options)
}
