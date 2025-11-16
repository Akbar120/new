'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface UseVoiceRecognitionOptions {
  onResult?: (transcript: string) => void
  onError?: (error: Error) => void
  continuous?: boolean
  interimResults?: boolean
  language?: string
}

export function useVoiceRecognition(options: UseVoiceRecognitionOptions = {}) {
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [isSupported, setIsSupported] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const finalTranscriptRef = useRef('')

  const {
    onResult,
    onError,
    continuous = true,
    interimResults = true,
    language = 'en-US'
  } = options

  useEffect(() => {
    // Check if Web Speech API is supported
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    
    if (!SpeechRecognition) {
      setError(new Error('Speech recognition is not supported in this browser'))
      setIsSupported(false)
      return
    }

    setIsSupported(true)

    // Initialize speech recognition
    const recognition = new SpeechRecognition()
    recognition.continuous = continuous
    recognition.interimResults = interimResults
    recognition.lang = language

    recognition.onstart = () => {
      setIsListening(true)
      setError(null)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false)
      const error = new Error(`Speech recognition error: ${event.error}`)
      setError(error)
      onError?.(error)
    }

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interimTranscript = ''
      let finalTranscript = finalTranscriptRef.current

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' '
        } else {
          interimTranscript += transcript
        }
      }

      finalTranscriptRef.current = finalTranscript
      const completeTranscript = finalTranscript + interimTranscript
      setTranscript(completeTranscript)

      // If we have final results, trigger callback
      if (finalTranscript.trim()) {
        onResult?.(finalTranscript.trim())
        finalTranscriptRef.current = ''
      }
    }

    recognitionRef.current = recognition

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [continuous, interimResults, language, onResult, onError])

  const startListening = useCallback(() => {
    if (!recognitionRef.current || !isSupported) {
      const error = new Error('Speech recognition is not supported')
      setError(error)
      onError?.(error)
      return
    }

    try {
      finalTranscriptRef.current = ''
      setTranscript('')
      recognitionRef.current.start()
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to start speech recognition')
      setError(error)
      onError?.(error)
    }
  }, [isSupported, onError])

  const stopListening = useCallback(() => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
  }, [isListening])

  return {
    isListening,
    transcript,
    isSupported,
    error,
    startListening,
    stopListening
  }
}