import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { clampPlaybackRate, PIXEL_RATES } from '../utils/videoPlayback'

const PlaybackContext = createContext(null)

export const PlaybackProvider = ({ children }) => {
  const [playbackSpeed, setPlaybackSpeedState] = useState(1)
  const [playerPixelRate, setPlayerPixelRateState] = useState('1080p')
  const [activeAudioId, setActiveAudioId] = useState(null)
  const activeAudioIdRef = useRef(null)

  const setPlaybackSpeed = useCallback((nextSpeed) => {
    setPlaybackSpeedState(clampPlaybackRate(nextSpeed))
  }, [])

  const setPlayerPixelRate = useCallback((rate) => {
    if (PIXEL_RATES.includes(rate)) setPlayerPixelRateState(rate)
  }, [])

  const claimAudio = useCallback((id) => {
    if (!id) return
    activeAudioIdRef.current = id
    setActiveAudioId(id)
  }, [])

  const releaseAudio = useCallback((id) => {
    if (activeAudioIdRef.current === id) {
      activeAudioIdRef.current = null
      setActiveAudioId(null)
    }
  }, [])

  return (
    <PlaybackContext.Provider
      value={{
        playbackSpeed,
        setPlaybackSpeed,
        playerPixelRate,
        setPlayerPixelRate,
        activeAudioId,
        activeAudioIdRef,
        claimAudio,
        releaseAudio,
      }}
    >
      {children}
    </PlaybackContext.Provider>
  )
}

export const usePlayback = () => {
  const ctx = useContext(PlaybackContext)
  if (!ctx) throw new Error('usePlayback must be used within PlaybackProvider')
  return ctx
}
