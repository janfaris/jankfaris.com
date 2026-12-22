import { useEffect, useRef, useState } from 'react'
import type { Lang } from '../content'

/** The part of the browser's speech recognition this page uses. TypeScript's DOM types don't include it yet. */
type Recognition = EventTarget & {
  lang: string
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
const speech = () => {
  const { SpeechRecognition, webkitSpeechRecognition } = window as SpeechWindow
  return SpeechRecognition ?? webkitSpeechRecognition
}

type Options = { lang: Lang; onWords(words: string): void; onDone(words: string): void; onRefused(): void }

/** Speak instead of typing. `available` turns false when the browser can't listen or the visitor says no. */
export function useVoice({ lang, onWords, onDone, onRefused }: Options) {
  const [available, setAvailable] = useState(() => !!speech())
  const [listening, setListening] = useState(false)
  const ear = useRef<Recognition | null>(null)
  useEffect(() => () => ear.current?.abort(), [])

  const toggle = () => {
    if (ear.current) return ear.current.stop()
    const Speech = speech()
    if (!Speech) return
    const recognition = ear.current = new Speech()
    let heard = ''
    recognition.lang = lang === 'es' ? 'es-PR' : 'en-US'
    recognition.interimResults = true
    recognition.onresult = ({ results }) => {
      heard = Array.from(results, r => r[0].transcript).join('')
      onWords(heard)
    }
    recognition.onerror = ({ error }) => {
      heard = ''
      if (!/not-allowed|service|audio-capture/.test(error)) return
      setAvailable(false)
      onRefused()
    }
    const end = recognition.onend = () => {
      ear.current = null
      setListening(false)
      if (heard) onDone(heard)
    }
    setListening(true)
    try {
      recognition.start()
    } catch {
      end()
    }
  }
  return { available, listening, toggle }
}
