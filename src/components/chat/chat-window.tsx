'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Mic, MicOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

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
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isOpen])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (inputValue.trim() && !isTyping) {
      onSendMessage(inputValue.trim())
      setInputValue('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  if (!isOpen) return null

  return (
    <div
      id="chat-window"
      className={cn(
        "fixed bottom-24 right-6 z-40 w-96 h-[500px] bg-background border rounded-lg shadow-xl flex flex-col",
        "transition-all duration-300 ease-in-out",
        className
      )}
      role="region"
      aria-label="Chat window"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-muted/50">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" aria-hidden="true" />
          <h3 className="font-semibold">AI Assistant</h3>
        </div>
        {isTyping && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>typing...</span>
          </div>
        )}
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
        <div className="space-y-4">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              <p>Hello! How can I help you today?</p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === 'user' ? "justify-end" : "justify-start"
                )}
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
                    <span className="text-xs">Sending...</span>
                  )}
                  {message.status === 'error' && (
                    <span className="text-xs text-destructive">Failed to send</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <form onSubmit={handleSubmit} className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={isTyping}
            className="flex-1"
            aria-label="Message input"
          />
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onVoiceToggle}
            disabled={isTyping}
            aria-label={isListening ? "Stop voice input" : "Start voice input"}
            className={cn(
              isListening && "bg-destructive text-destructive-foreground"
            )}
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
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  )
}