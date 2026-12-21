import { useSyncExternalStore } from 'react'
import { isMuted, setMuted, soundAvailable, subscribeMute } from './interfaceSound'

export function useSoundMuted() {
  const muted = useSyncExternalStore(subscribeMute, isMuted, isMuted)
  return { muted, available: soundAvailable(), toggle: () => setMuted(!muted) }
}

export const SOUND_ON_PATH = 'M4 9v6h4l5 4V5L8 9H4Z M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12'
export const SOUND_OFF_PATH = 'M4 9v6h4l5 4V5L8 9H4Z M17 9.5l5 5 M22 9.5l-5 5'
