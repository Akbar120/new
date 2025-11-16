'use client'

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { ChatConfig, getChatConfig } from './config'
import { LLMService, LLMMessage } from './llm-service'
import { WebhookClient, ChatTranscript } from './webhook'
import { ChatAnalyticsCollector } from './webhook'
import { Message } from '@/components/chat/chat-window'

interface ChatContextType {
  config: ChatConfig
  messages: Message[]
  isLoading: boolean
  error: Error | null
  sessionId: string
  isListening: boolean
  
  sendMessage: (content: string) => Promise<string>
  startSession: () => void
  endSession: () => void
  clearMessages: () => void
  
  // Voice recognition
  startVoiceRecognition: () => void
  stopVoiceRecognition: () => void
  
  // Analytics
  getAnalytics: () => any
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function useChatContext() {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChatContext must be used within a ChatProvider')
  }
  return context
}

interface ChatProviderProps {
  children: React.ReactNode
  config?: Partial<ChatConfig>
}

export function ChatProvider({ children, config: userConfig }: ChatProviderProps) {
  const [config] = useState(() => ({ ...getChatConfig(), ...userConfig }))
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [sessionId, setSessionId] = useState('')
  const [isListening, setIsListening] = useState(false)
  
  const [llmService] = useState(() => new LLMService(config))
  const [webhookClient] = useState(() => config.webhookEnabled && config.webhookUrl ? new WebhookClient({
    url: config.webhookUrl,
    secret: config.webhookSecret,
    apiKey: config.webhookApiKey
  }) : null)
  const [analytics] = useState(() => new ChatAnalyticsCollector())

  // Initialize session
  useEffect(() => {
    startSession()
    return () => {
      endSession()
    }
  }, [])

  const startSession = useCallback(() => {
    const newSessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    setSessionId(newSessionId)
    analytics.startSession(newSessionId)
    
    // Add welcome message
    const welcomeMessage: Message = {
      id: `welcome-${Date.now()}`,
      content: 'Hello! I\'m your AI assistant. How can I help you today?',
      role: 'assistant',
      timestamp: new Date()
    }
    setMessages([welcomeMessage])
  }, [analytics])

  const endSession = useCallback(async () => {
    if (!sessionId) return

    analytics.endSession(sessionId)
    
    // Send transcript via webhook if enabled
    if (webhookClient && messages.length > 1) {
      try {
        const transcript: ChatTranscript = {
          sessionId,
          startTime: messages[0]?.timestamp.toISOString() || new Date().toISOString(),
          endTime: new Date().toISOString(),
          messages: messages.map(msg => ({
            id: msg.id,
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp.toISOString()
          })),
          metadata: {
            totalMessages: messages.length,
            duration: messages.length > 0 ? 
              Date.now() - messages[0].timestamp.getTime() : 0
          }
        }
        
        await webhookClient.sendChatTranscript(transcript)
      } catch (error) {
        console.error('Failed to send chat transcript:', error)
      }
    }
  }, [sessionId, messages, webhookClient, analytics])

  const clearMessages = useCallback(() => {
    setMessages([])
    setError(null)
  }, [])

  const sendMessage = useCallback(async (content: string): Promise<string> => {
    if (!llmService.isConfigured()) {
      const error = new Error('AI service is not configured. Please set up an AI provider.')
      setError(error)
      throw error
    }

    setIsLoading(true)
    setError(null)

    try {
      // Add user message
      const userMessage: Message = {
        id: `user-${Date.now()}`,
        content,
        role: 'user',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, userMessage])
      analytics.recordMessage(sessionId, false)

      // Convert to LLM format
      const llmMessages: LLMMessage[] = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })).concat([{ role: 'user', content }])

      // Send to LLM
      const response = await llmService.sendMessage(llmMessages)

      // Add AI response
      const aiMessage: Message = {
        id: `ai-${Date.now()}`,
        content: response.content,
        role: 'assistant',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, aiMessage])
      analytics.recordMessage(sessionId, false)

      return response.content
    } catch (error) {
      const err = error instanceof Error ? error : new Error('Failed to send message')
      setError(err)
      analytics.recordError()
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [llmService, messages, sessionId, analytics])

  const startVoiceRecognition = useCallback(() => {
    setIsListening(true)
  }, [])

  const stopVoiceRecognition = useCallback(() => {
    setIsListening(false)
  }, [])

  const getAnalytics = useCallback(() => {
    return analytics.getAnalytics()
  }, [analytics])

  const value: ChatContextType = {
    config,
    messages,
    isLoading,
    error,
    sessionId,
    isListening,
    sendMessage,
    startSession,
    endSession,
    clearMessages,
    startVoiceRecognition,
    stopVoiceRecognition,
    getAnalytics
  }

  return (
    <ChatContext.Provider value={value}>
      {children}
    </ChatContext.Provider>
  )
}