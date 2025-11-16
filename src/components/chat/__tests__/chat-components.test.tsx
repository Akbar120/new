import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatButton } from '../chat-button'
import { ChatWindow, Message } from '../chat-window'
import { ChatWindowAccessible } from '../chat-window-accessible'
import '@testing-library/jest-dom'

// Mock window.SpeechRecognition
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

describe('Chat Components', () => {
  describe('ChatButton', () => {
    it('renders chat button in closed state', () => {
      render(<ChatButton onClick={jest.fn()} isOpen={false} />)
      
      const button = screen.getByRole('button', { name: /open chat/i })
      expect(button).toBeInTheDocument()
      expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(button).toHaveAttribute('aria-controls', 'chat-window')
    })

    it('renders chat button in open state', () => {
      render(<ChatButton onClick={jest.fn()} isOpen={true} />)
      
      const button = screen.getByRole('button', { name: /close chat/i })
      expect(button).toBeInTheDocument()
      expect(button).toHaveAttribute('aria-expanded', 'true')
    })

    it('calls onClick when button is clicked', async () => {
      const user = userEvent.setup()
      const mockOnClick = jest.fn()
      
      render(<ChatButton onClick={mockOnClick} isOpen={false} />)
      
      const button = screen.getByRole('button')
      await user.click(button)
      
      expect(mockOnClick).toHaveBeenCalledTimes(1)
    })

    it('has proper accessibility attributes', () => {
      render(<ChatButton onClick={jest.fn()} isOpen={false} />)
      
      const button = screen.getByRole('button')
      expect(button).toHaveClass('focus:outline-none', 'focus:ring-4')
    })
  })

  describe('ChatWindow', () => {
    const mockMessages: Message[] = [
      {
        id: '1',
        content: 'Hello',
        role: 'user',
        timestamp: new Date('2024-01-01T10:00:00Z')
      },
      {
        id: '2',
        content: 'Hi there!',
        role: 'assistant',
        timestamp: new Date('2024-01-01T10:01:00Z')
      }
    ]

    const defaultProps = {
      isOpen: true,
      messages: mockMessages,
      onSendMessage: jest.fn(),
      isTyping: false,
      isListening: false,
      onVoiceToggle: jest.fn()
    }

    it('renders chat window when open', () => {
      render(<ChatWindow {...defaultProps} />)
      
      const chatWindow = screen.getByRole('region', { name: /chat window/i })
      expect(chatWindow).toBeInTheDocument()
    })

    it('does not render chat window when closed', () => {
      render(<ChatWindow {...defaultProps} isOpen={false} />)
      
      const chatWindow = screen.queryByRole('region', { name: /chat window/i })
      expect(chatWindow).not.toBeInTheDocument()
    })

    it('displays messages correctly', () => {
      render(<ChatWindow {...defaultProps} />)
      
      expect(screen.getByText('Hello')).toBeInTheDocument()
      expect(screen.getByText('Hi there!')).toBeInTheDocument()
    })

    it('shows typing indicator when typing', () => {
      render(<ChatWindow {...defaultProps} isTyping={true} />)
      
      expect(screen.getByText('typing...')).toBeInTheDocument()
    })

    it('handles message sending', async () => {
      const user = userEvent.setup()
      const mockOnSendMessage = jest.fn()
      
      render(<ChatWindow {...defaultProps} onSendMessage={mockOnSendMessage} />)
      
      const input = screen.getByRole('textbox', { name: /message input/i })
      const sendButton = screen.getByRole('button', { name: /send message/i })
      
      await user.type(input, 'Test message')
      await user.click(sendButton)
      
      expect(mockOnSendMessage).toHaveBeenCalledWith('Test message')
    })

    it('handles voice toggle', async () => {
      const user = userEvent.setup()
      const mockOnVoiceToggle = jest.fn()
      
      render(<ChatWindow {...defaultProps} onVoiceToggle={mockOnVoiceToggle} />)
      
      const voiceButton = screen.getByRole('button', { name: /start voice input/i })
      await user.click(voiceButton)
      
      expect(mockOnVoiceToggle).toHaveBeenCalledTimes(1)
    })

    it('handles Enter key for sending messages', async () => {
      const user = userEvent.setup()
      const mockOnSendMessage = jest.fn()
      
      render(<ChatWindow {...defaultProps} onSendMessage={mockOnSendMessage} />)
      
      const input = screen.getByRole('textbox', { name: /message input/i })
      
      await user.type(input, 'Test message{Enter}')
      
      expect(mockOnSendMessage).toHaveBeenCalledWith('Test message')
    })
  })

  describe('ChatWindowAccessible', () => {
    const defaultProps = {
      isOpen: true,
      messages: [],
      onSendMessage: jest.fn(),
      isTyping: false,
      isListening: false,
      onVoiceToggle: jest.fn()
    }

    it('announces chat window opening', () => {
      render(<ChatWindowAccessible {...defaultProps} />)
      
      // Check for live region announcements
      const liveRegion = screen.getByRole('region', { name: /chat window/i })
      expect(liveRegion).toHaveAttribute('aria-live', 'polite')
    })

    it('provides keyboard navigation', async () => {
      const user = userEvent.setup()
      const mockOnSendMessage = jest.fn()
      
      render(<ChatWindowAccessible {...defaultProps} onSendMessage={mockOnSendMessage} />)
      
      const input = screen.getByRole('textbox', { name: /message input/i })
      
      await user.type(input, 'Test{Enter}')
      
      expect(mockOnSendMessage).toHaveBeenCalledWith('Test')
    })

    it('supports reduced motion preference', () => {
      // Mock prefers-reduced-motion
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: jest.fn().mockImplementation(query => ({
          matches: query === '(prefers-reduced-motion: reduce)',
          media: query,
          onchange: null,
          addListener: jest.fn(),
          removeListener: jest.fn(),
          addEventListener: jest.fn(),
          removeEventListener: jest.fn(),
          dispatchEvent: jest.fn(),
        })),
      })
      
      render(<ChatWindowAccessible {...defaultProps} />)
      
      const chatWindow = screen.getByRole('region', { name: /chat window/i })
      expect(chatWindow).toHaveClass('transition-none')
    })

    it('provides proper ARIA labels', () => {
      render(<ChatWindowAccessible {...defaultProps} />)
      
      expect(screen.getByRole('region', { name: /chat window/i })).toBeInTheDocument()
      expect(screen.getByRole('textbox', { name: /message input/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /send message/i })).toBeInTheDocument()
    })

    it('announces new messages', () => {
      const messages: Message[] = [{
        id: '1',
        content: 'New AI message',
        role: 'assistant',
        timestamp: new Date()
      }]
      
      render(<ChatWindowAccessible {...defaultProps} messages={messages} />)
      
      const messageElement = screen.getByRole('article', { 
        name: /ai assistant said: new ai message/i 
      })
      expect(messageElement).toBeInTheDocument()
    })
  })

  describe('Voice Recognition', () => {
    it('handles voice recognition start', async () => {
      const user = userEvent.setup()
      const mockOnVoiceToggle = jest.fn()
      
      render(<ChatWindow {...defaultProps} onVoiceToggle={mockOnVoiceToggle} />)
      
      const voiceButton = screen.getByRole('button', { name: /start voice input/i })
      await user.click(voiceButton)
      
      expect(mockOnVoiceToggle).toHaveBeenCalledTimes(1)
    })

    it('shows voice recognition state', () => {
      render(<ChatWindow {...defaultProps} isListening={true} />)
      
      const voiceButton = screen.getByRole('button', { name: /stop voice input/i })
      expect(voiceButton).toHaveClass('bg-destructive')
    })
  })

  describe('Error Handling', () => {
    it('shows error message when message fails to send', () => {
      const messages: Message[] = [{
        id: '1',
        content: 'Failed message',
        role: 'assistant',
        timestamp: new Date(),
        status: 'error'
      }]
      
      render(<ChatWindow {...defaultProps} messages={messages} />)
      
      expect(screen.getByText('Failed to send message')).toBeInTheDocument()
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('shows sending status', () => {
      const messages: Message[] = [{
        id: '1',
        content: 'Sending message',
        role: 'user',
        timestamp: new Date(),
        status: 'sending'
      }]
      
      render(<ChatWindow {...defaultProps} messages={messages} />)
      
      expect(screen.getByText('Sending...')).toBeInTheDocument()
    })
  })

  describe('Empty State', () => {
    it('shows welcome message when no messages', () => {
      render(<ChatWindow {...defaultProps} messages={[]} />)
      
      expect(screen.getByText('Hello! How can I help you today?')).toBeInTheDocument()
      expect(screen.getByRole('status')).toBeInTheDocument()
    })
  })
})