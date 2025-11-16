import { ChatConfig } from './config'

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export interface LLMResponse {
  content: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  model?: string
}

export interface LLMProvider {
  sendMessage(messages: LLMMessage[]): Promise<LLMResponse>
  isConfigured(): boolean
}

export class OpenAIProvider implements LLMProvider {
  private apiKey: string
  private model: string
  private baseUrl: string

  constructor(config: ChatConfig) {
    this.apiKey = config.llmApiKey
    this.model = config.llmModel || 'gpt-3.5-turbo'
    this.baseUrl = config.llmBaseUrl || 'https://api.openai.com/v1'
  }

  isConfigured(): boolean {
    return !!this.apiKey
  }

  async sendMessage(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key is not configured')
    }

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: messages.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          temperature: 0.7,
          max_tokens: 1000
        })
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
        throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`)
      }

      const data = await response.json()
      
      return {
        content: data.choices[0]?.message?.content || '',
        usage: data.usage ? {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens
        } : undefined,
        model: data.model
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Failed to communicate with OpenAI API')
    }
  }
}

export class AnthropicProvider implements LLMProvider {
  private apiKey: string
  private model: string
  private baseUrl: string

  constructor(config: ChatConfig) {
    this.apiKey = config.llmApiKey
    this.model = config.llmModel || 'claude-3-haiku-20240307'
    this.baseUrl = config.llmBaseUrl || 'https://api.anthropic.com/v1'
  }

  isConfigured(): boolean {
    return !!this.apiKey
  }

  async sendMessage(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.isConfigured()) {
      throw new Error('Anthropic API key is not configured')
    }

    try {
      // Find the last user message and system message
      const userMessage = messages.filter(m => m.role === 'user').pop()
      const systemMessage = messages.filter(m => m.role === 'system').pop()

      if (!userMessage) {
        throw new Error('No user message found')
      }

      const response = await fetch(`${this.baseUrl}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: this.model,
          messages: [{ role: 'user', content: userMessage.content }],
          system: systemMessage?.content,
          max_tokens: 1000,
          temperature: 0.7
        })
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
        throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`)
      }

      const data = await response.json()
      
      return {
        content: data.content[0]?.text || '',
        usage: data.usage ? {
          promptTokens: data.usage.input_tokens,
          completionTokens: data.usage.output_tokens,
          totalTokens: data.usage.input_tokens + data.usage.output_tokens
        } : undefined,
        model: data.model
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Failed to communicate with Anthropic API')
    }
  }
}

export class GeminiProvider implements LLMProvider {
  private apiKey: string
  private model: string
  private baseUrl: string

  constructor(config: ChatConfig) {
    this.apiKey = config.llmApiKey
    this.model = config.llmModel || 'gemini-pro'
    this.baseUrl = config.llmBaseUrl || 'https://generativelanguage.googleapis.com/v1beta'
  }

  isConfigured(): boolean {
    return !!this.apiKey
  }

  async sendMessage(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key is not configured')
    }

    try {
      // Convert messages to Gemini format
      const parts = messages.map(msg => ({
        text: msg.content
      }))

      const response = await fetch(`${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1000
          }
        })
      })

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
        throw new Error(`Gemini API error: ${error.error?.message || response.statusText}`)
      }

      const data = await response.json()
      
      return {
        content: data.candidates[0]?.content?.parts[0]?.text || '',
        usage: undefined, // Gemini doesn't provide usage data in the same format
        model: this.model
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Failed to communicate with Gemini API')
    }
  }
}

export class LLMService {
  private provider: LLMProvider

  constructor(config: ChatConfig) {
    switch (config.llmProvider) {
      case 'openai':
        this.provider = new OpenAIProvider(config)
        break
      case 'anthropic':
        this.provider = new AnthropicProvider(config)
        break
      case 'gemini':
        this.provider = new GeminiProvider(config)
        break
      default:
        throw new Error(`Unsupported LLM provider: ${config.llmProvider}`)
    }
  }

  isConfigured(): boolean {
    return this.provider.isConfigured()
  }

  async sendMessage(messages: LLMMessage[]): Promise<LLMResponse> {
    if (!this.isConfigured()) {
      throw new Error('LLM service is not properly configured')
    }

    return this.provider.sendMessage(messages)
  }

  async sendSingleMessage(content: string, systemPrompt?: string): Promise<LLMResponse> {
    const messages: LLMMessage[] = []
    
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt })
    }
    
    messages.push({ role: 'user', content })
    
    return this.sendMessage(messages)
  }
}