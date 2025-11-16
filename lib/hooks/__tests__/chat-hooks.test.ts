import { renderHook, act, waitFor } from '@testing-library/react'
import { useChat } from '../use-chat'
import { useVoiceRecognition } from '../use-voice-recognition'

// Mock fetch for API calls
global.fetch = jest.fn()

// Mock Web Speech API
const mockSpeechRecognition = {
  start: jest.fn(),
  stop: jest.fn(),
  onresult: null,
  onerror: null,
  onstart: null,
  onend: null,
  continuous: false,
  interimResults: false,
  lang: 'en-US'
}

Object.defineProperty(window, 'SpeechRecognition', {
  value: jest.fn(() => mockSpeechRecognition),
  writable: true
})

Object.defineProperty(window, 'webkitSpeechRecognition', {
  value: jest.fn(() => mockSpeechRecognition),
  writable: true
})

describe('Chat Hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(global.fetch as jest.Mock).mockClear()
  })

  describe('useChat', () => {
    it('initializes with correct default state', () => {
      const { result } = renderHook(() => useChat())
      
      expect(result.current.isLoading).toBe(false)
      expect(result.current.error).toBe(null)
      expect(result.current.sendMessage).toBeInstanceOf(Function)
    })

    it('sends message successfully', async () => {
      const { result } = renderHook(() => useChat())
      
      // Mock successful API response
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          content: 'AI response',
          usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 },
          model: 'gpt-3.5-turbo'
        })
      })

      let response: string
      await act(async () => {
        response = await result.current.sendMessage('Hello')
      })

      expect(response!).toBe('AI response')
      expect(result.current.isLoading).toBe(false)
      expect(result.current.error).toBe(null)
    })

    it('handles API errors', async () => {
      const { result } = renderHook(() => useChat())
      
      // Mock failed API response
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'))

      await act(async () => {
        try {
          await result.current.sendMessage('Hello')
        } catch (error) {
          // Expected to throw
        }
      })

      expect(result.current.error).toBeInstanceOf(Error)
      expect(result.current.error?.message).toBe('Failed to send message')
      expect(result.current.isLoading).toBe(false)
    })

    it('calls onSuccess callback', async () => {
      const onSuccess = jest.fn()
      const { result } = renderHook(() => useChat({ onSuccess }))
      
      // Mock successful API response
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          content: 'AI response',
          usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 }
        })
      })

      await act(async () => {
        await result.current.sendMessage('Hello')
      })

      expect(onSuccess).toHaveBeenCalledWith('AI response')
    })

    it('calls onError callback', async () => {
      const onError = jest.fn()
      const { result } = renderHook(() => useChat({ onError }))
      
      // Mock failed API response
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'))

      await act(async () => {
        try {
          await result.current.sendMessage('Hello')
        } catch (error) {
          // Expected to throw
        }
      })

      expect(onError).toHaveBeenCalledWith(expect.any(Error))
    })
  })

  describe('useVoiceRecognition', () => {
    it('initializes with correct default state', () => {
      const { result } = renderHook(() => useVoiceRecognition())
      
      expect(result.current.isListening).toBe(false)
      expect(result.current.transcript).toBe('')
      expect(result.current.isSupported).toBe(true)
      expect(result.current.error).toBe(null)
    })

    it('starts voice recognition', () => {
      const { result } = renderHook(() => useVoiceRecognition())
      
      act(() => {
        result.current.startListening()
      })

      expect(mockSpeechRecognition.start).toHaveBeenCalledTimes(1)
    })

    it('stops voice recognition', () => {
      const { result } = renderHook(() => useVoiceRecognition())
      
      act(() => {
        result.current.startListening()
      })

      act(() => {
        result.current.stopListening()
      })

      expect(mockSpeechRecognition.stop).toHaveBeenCalledTimes(1)
    })

    it('handles speech recognition results', () => {
      const onResult = jest.fn()
      const { result } = renderHook(() => useVoiceRecognition({ onResult }))
      
      // Simulate speech recognition result
      act(() => {
        result.current.startListening()
      })

      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            isFinal: true,
            0: { transcript: 'Hello world' }
          }
        ]
      }

      act(() => {
        if (mockSpeechRecognition.onresult) {
          mockSpeechRecognition.onresult(mockEvent)
        }
      })

      expect(result.current.transcript).toBe('Hello world')
      expect(onResult).toHaveBeenCalledWith('Hello world')
    })

    it('handles speech recognition errors', () => {
      const onError = jest.fn()
      const { result } = renderHook(() => useVoiceRecognition({ onError }))
      
      act(() => {
        result.current.startListening()
      })

      const mockErrorEvent = {
        error: 'network'
      }

      act(() => {
        if (mockSpeechRecognition.onerror) {
          mockSpeechRecognition.onerror(mockErrorEvent)
        }
      })

      expect(result.current.error).toBeInstanceOf(Error)
      expect(result.current.error?.message).toContain('network')
      expect(onError).toHaveBeenCalledWith(expect.any(Error))
    })

    it('handles browser without speech recognition support', () => {
      // Temporarily remove SpeechRecognition
      const originalSpeechRecognition = window.SpeechRecognition
      const originalWebkitSpeechRecognition = window.webkitSpeechRecognition
      
      // @ts-ignore
      delete window.SpeechRecognition
      // @ts-ignore
      delete window.webkitSpeechRecognition

      const { result } = renderHook(() => useVoiceRecognition())
      
      expect(result.current.isSupported).toBe(false)
      expect(result.current.error?.message).toContain('not supported')

      // Restore
      window.SpeechRecognition = originalSpeechRecognition
      window.webkitSpeechRecognition = originalWebkitSpeechRecognition
    })

    it('respects continuous and interimResults options', () => {
      renderHook(() => useVoiceRecognition({
        continuous: true,
        interimResults: true
      }))

      expect(mockSpeechRecognition.continuous).toBe(true)
      expect(mockSpeechRecognition.interimResults).toBe(true)
    })

    it('uses custom language setting', () => {
      renderHook(() => useVoiceRecognition({ language: 'es-ES' }))

      expect(mockSpeechRecognition.lang).toBe('es-ES')
    })
  })
})