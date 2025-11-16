'use client'

import { useState, useEffect, useCallback } from 'react'
import { ChatButton } from './chat-button'
import { ChatWindow, Message } from './chat-window'
import { useChatContext } from '@/lib/chat/context'
import { useVoiceRecognition } from '@/lib/hooks/use-voice-recognition'

export function Chat() {
  const [isOpen, setIsOpen] = useState(false)
  const { messages, isLoading, sendMessage, isListening, startVoiceRecognition, stopVoiceRecognition } = useChatContext()

  const { transcript, startListening, stopListening } = useVoiceRecognition({
    onResult: (transcript) => {
      if (transcript && isOpen) {
        handleSendMessage(transcript)
      }
    }
  })

  const handleToggleChat = useCallback(() => {
    setIsOpen(prev => !prev)
  }, [])

  const handleSendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return

    try {
      await sendMessage(content.trim())
    } catch (error) {
      console.error('Failed to send message:', error)
    }
  }, [sendMessage])

  const handleVoiceToggle = useCallback(() => {
    if (isListening) {
      stopListening()
      stopVoiceRecognition()
    } else {
      startListening()
      startVoiceRecognition()
    }
  }, [isListening, startListening, stopListening, startVoiceRecognition, stopVoiceRecognition])

  return (
    <>
      {/* <ChatButton
        onClick={handleToggleChat}
        isOpen={isOpen}
      />
      <ChatWindow
        isOpen={isOpen}
        messages={messages}
        onSendMessage={handleSendMessage}
        isTyping={isLoading}
        isListening={isListening}
        onVoiceToggle={handleVoiceToggle}
      /> */}
    </>
  )
}