'use client'

import { useState, useCallback } from 'react'

interface UseChatOptions {
  onError?: (error: Error) => void
  onSuccess?: (response: string) => void
}

export function useChat(options: UseChatOptions = {}) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  const sendMessage = useCallback(async (message: string): Promise<string> => {
    setIsLoading(true)
    setError(null)

    try {
      // For now, return a mock response since no LLM is configured
      // In a real implementation, this would call the AI API
      const mockResponse = `I received your message: "${message}". This is a mock response since no AI service is configured. Please set up an AI service like OpenAI, Anthropic, or Google Gemini to enable real AI responses.`
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000))
      
      options.onSuccess?.(mockResponse)
      return mockResponse
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to send message')
      setError(error)
      options.onError?.(error)
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [options])

  return {
    sendMessage,
    isLoading,
    error
  }
}