import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatProvider } from '@/lib/chat/context'
import { Chat } from '@/components/chat'
import { ChatConfigPanel } from '@/components/chat/chat-config-panel'

// Mock the chat API
const mockSendMessage = jest.fn().mockResolvedValue({
  content: 'AI response',
  usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 },
  model: 'gpt-3.5-turbo'
})

// Mock fetch
global.fetch = jest.fn().mockImplementation((url) => {
  if (url.includes('/api/chat')) {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({
        content: 'AI response',
        usage: { promptTokens: 10, completionTokens: 20, totalTokens: 30 },
        model: 'gpt-3.5-turbo'
      })
    })
  }
  return Promise.resolve({ ok: true, json: () => Promise.resolve({}) })
})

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

describe('Chat Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders chat button and opens chat window', async () => {
    const user = userEvent.setup()
    
    render(
      <ChatProvider>
        <div>Test Content</div>
        <Chat />
      </ChatProvider>
    )

    // Chat button should be visible
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    expect(chatButton).toBeInTheDocument()

    // Click to open chat
    await user.click(chatButton)

    // Chat window should open
    const chatWindow = screen.getByRole('region', { name: /chat window/i })
    expect(chatWindow).toBeInTheDocument()

    // Button should now show close state
    expect(screen.getByRole('button', { name: /close chat/i })).toBeInTheDocument()
  })

  it('sends and receives messages', async () => {
    const user = userEvent.setup()
    
    render(
      <ChatProvider>
        <Chat />
      </ChatProvider>
    )

    // Open chat
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    await user.click(chatButton)

    // Type and send message
    const input = screen.getByRole('textbox', { name: /message input/i })
    const sendButton = screen.getByRole('button', { name: /send message/i })

    await user.type(input, 'Hello AI')
    await user.click(sendButton)

    // Wait for AI response
    await waitFor(() => {
      expect(screen.getByText('Hello AI')).toBeInTheDocument()
    })

    // Check that API was called
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/chat'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json'
        })
      })
    )
  })

  it('handles voice input', async () => {
    const user = userEvent.setup()
    
    render(
      <ChatProvider>
        <Chat />
      </ChatProvider>
    )

    // Open chat
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    await user.click(chatButton)

    // Start voice recognition
    const voiceButton = screen.getByRole('button', { name: /start voice input/i })
    await user.click(voiceButton)

    // Voice recognition should start
    expect(mockSpeechRecognition.start).toHaveBeenCalledTimes(1)

    // Button should now show stop state
    expect(screen.getByRole('button', { name: /stop voice input/i })).toBeInTheDocument()

    // Stop voice recognition
    await user.click(screen.getByRole('button', { name: /stop voice input/i }))
    expect(mockSpeechRecognition.stop).toHaveBeenCalledTimes(1)
  })

  it('handles configuration panel', async () => {
    const user = userEvent.setup()
    const mockOnSave = jest.fn()
    
    const defaultConfig = {
      llmProvider: 'openai' as const,
      llmApiKey: '',
      llmModel: 'gpt-3.5-turbo',
      webhookEnabled: false,
      analyticsEnabled: true
    }

    render(
      <ChatConfigPanel
        currentConfig={defaultConfig}
        onSave={mockOnSave}
      />
    )

    // Configuration panel should be visible
    expect(screen.getByRole('heading', { name: /chat configuration/i })).toBeInTheDocument()

    // Update API key
    const apiKeyInput = screen.getByLabelText(/api key/i)
    await user.type(apiKeyInput, 'test-api-key')

    // Save configuration
    const saveButton = screen.getByRole('button', { name: /save configuration/i })
    await user.click(saveButton)

    // Verify save was called
    await waitFor(() => {
      expect(mockOnSave).toHaveBeenCalledWith(
        expect.objectContaining({
          llmApiKey: 'test-api-key'
        })
      )
    })
  })

  it('handles accessibility features', async () => {
    const user = userEvent.setup()
    
    render(
      <ChatProvider>
        <Chat />
      </ChatProvider>
    )

    // Open chat
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    await user.click(chatButton)

    // Check ARIA attributes
    const chatWindow = screen.getByRole('region', { name: /chat window/i })
    expect(chatWindow).toHaveAttribute('aria-live', 'polite')

    // Check keyboard navigation
    const input = screen.getByRole('textbox', { name: /message input/i })
    expect(input).toHaveFocus()

    // Check voice button has proper ARIA attributes
    const voiceButton = screen.getByRole('button', { name: /start voice input/i })
    expect(voiceButton).toHaveAttribute('aria-pressed', 'false')
  })

  it('handles error states', async () => {
    // Mock failed API response
    ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('API Error'))
    
    const user = userEvent.setup()
    
    render(
      <ChatProvider>
        <Chat />
      </ChatProvider>
    )

    // Open chat
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    await user.click(chatButton)

    // Try to send message
    const input = screen.getByRole('textbox', { name: /message input/i })
    const sendButton = screen.getByRole('button', { name: /send message/i })

    await user.type(input, 'Test message')
    await user.click(sendButton)

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText(/sorry, i encountered an error/i)).toBeInTheDocument()
    })
  })

  it('handles empty state', async () => {
    render(
      <ChatProvider>
        <Chat />
      </ChatProvider>
    )

    // Open chat
    const chatButton = screen.getByRole('button', { name: /open chat/i })
    await userEvent.click(chatButton)

    // Should show welcome message
    expect(screen.getByText(/hello! how can i help you today/i)).toBeInTheDocument()
  })
})