'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Loader2, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { createAnnouncer, handleKeyboardNavigation, prefersReducedMotion } from '@/lib/chat/accessibility'

export interface Message {
  id: string
  content: string
  role: 'user' | 'assistant' | 'system'
  timestamp: Date
  status?: 'sending' | 'sent' | 'error'
}

interface ChatWindowProps {
  isOpen: boolean
  messages: Message[]
  onSendMessage: (message: string) => void
  isTyping: boolean
  isListening: boolean
  onVoiceToggle: () => void
  className?: string
}

export function ChatWindow({
  isOpen,
  messages,
  onSendMessage,
  isTyping,
  isListening,
  onVoiceToggle,
  className
}: ChatWindowProps) {
  const [inputValue, setInputValue] = useState('')
  const [isMuted, setIsMuted] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const windowRef = useRef<HTMLDivElement>(null)
  const announcerRef = useRef<ReturnType<typeof createAnnouncer> | null>(null)

  // Initialize accessibility features
  useEffect(() => {
    announcerRef.current = createAnnouncer()
    return () => {
      announcerRef.current?.releaseFocus()
    }
  }, [])

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  // Focus management
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
      announcerRef.current?.announcePolite('Chat window opened')
      
      // Trap focus in chat window
      if (windowRef.current) {
        announcerRef.current?.trapFocus(windowRef.current)
      }
    } else if (!isOpen && windowRef.current) {
      announcerRef.current?.releaseFocus()
      announcerRef.current?.announcePolite('Chat window closed')
    }
  }, [isOpen])

  // Announce new messages
  useEffect(() => {
    if (messages.length > 0) {
      const lastMessage = messages[messages.length - 1]
      if (lastMessage.role === 'assistant' && !lastMessage.status) {
        announcerRef.current?.announcePolite(`AI assistant says: ${lastMessage.content}`)
      }
    }
  }, [messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim() && !isTyping) {
      onSendMessage(inputValue.trim())
      setInputValue('')
      announcerRef.current?.announcePolite('Message sent')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    handleKeyboardNavigation(e, {
      onEscape: () => {
        // Allow escape to close chat if it's open
        if (isOpen) {
          // This would need to be passed as a prop
          console.log('Escape pressed - would close chat')
        }
      },
      onEnter: () => {
        if (e.target === inputRef.current && !e.shiftKey) {
          e.preventDefault()
          handleSubmit(e)
        }
      }
    })
  }

  const handleVoiceToggle = () => {
    onVoiceToggle()
    announcerRef.current?.announcePolite(
      isListening ? 'Voice recognition stopped' : 'Voice recognition started'
    )
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
    announcerRef.current?.announcePolite(
      isMuted ? 'Sound enabled' : 'Sound muted'
    )
  }

  if (!isOpen) return null

  return (
    <div
      ref={windowRef}
      id="chat-window"
      className={cn(
        "fixed bottom-24 right-6 z-40 w-96 h-[500px] bg-background border rounded-lg shadow-xl flex flex-col",
        "transition-all duration-300 ease-in-out",
        prefersReducedMotion() && "transition-none",
        className
      )}
      role="region"
      aria-label="Chat window"
      aria-live="polite"
    >
      {/* Header with accessibility controls */}
      <div className="flex items-center justify-between p-4 border-b bg-muted/50">
        <div className="flex items-center gap-2">
          <div 
            className="w-2 h-2 rounded-full bg-green-500" 
            aria-hidden="true"
            role="status"
            aria-label="AI assistant is online"
          />
          <h3 className="font-semibold">AI Assistant</h3>
        </div>
        
        <div className="flex items-center gap-2">
          {isTyping && (
            <div className="flex items-center gap-1 text-sm text-muted-foreground" aria-live="polite">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>typing...</span>
            </div>
          )}
          
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleMute}
            aria-label={isMuted ? "Enable sound notifications" : "Disable sound notifications"}
            className="h-8 w-8"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Messages with enhanced accessibility */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4" role="log" aria-label="Chat messages">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8" role="status">
              <p>Hello! How can I help you today?</p>
              <p className="text-sm mt-2">You can type your message or use the microphone button for voice input.</p>
            </div>
          ) : (
            messages.map((message, index) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === 'user' ? "justify-end" : "justify-start"
                )}
                role="article"
                aria-label={`${message.role === 'user' ? 'You said' : 'AI assistant said'}: ${message.content}`}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-lg px-3 py-2 text-sm",
                    message.role === 'user'
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted",
                    message.status === 'sending' && "opacity-70"
                  )}
                >
                  <p>{message.content}</p>
                  <time
                    className="text-xs opacity-70 mt-1 block"
                    dateTime={message.timestamp.toISOString()}
                  >
                    {message.timestamp.toLocaleTimeString()}
                  </time>
                  {message.status === 'sending' && (
                    <span className="text-xs" aria-live="polite">Sending...</span>
                  )}
                  {message.status === 'error' && (
                    <span className="text-xs text-destructive" role="alert">
                      Failed to send message
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Input Area with enhanced accessibility */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message... (Press Enter to send, Escape to close)"
            disabled={isTyping}
            className="flex-1"
            aria-label="Message input"
            aria-describedby="input-help"
            maxLength={1000}
          />
          <div id="input-help" className="sr-only">
            Type your message and press Enter to send, or use the microphone button for voice input.
          </div>
          
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={handleVoiceToggle}
            disabled={isTyping}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            className={cn(
              isListening && "bg-destructive text-destructive-foreground"
            )}
            aria-pressed={isListening}
          >
            {isListening ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
          
          <Button
            type="submit"
            size="icon"
            disabled={!inputValue.trim() || isTyping}
            aria-label="Send message"
            aria-describedby="send-help"
          >
            <Send className="h-4 w-4" />
            <span id="send-help" className="sr-only">Send your message</span>
          </Button>
        </div>
        
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {isTyping ? "AI assistant is typing" : ""}
        </div>
      </form>
    </div>
  )
}