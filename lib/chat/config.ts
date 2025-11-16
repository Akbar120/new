export interface ChatConfig {
  // LLM Configuration
  llmProvider: 'openai' | 'anthropic' | 'gemini' | 'openrouter'
  llmApiKey: string
  llmModel?: string
  llmBaseUrl?: string
  
  // Webhook Configuration
  webhookUrl?: string
  webhookSecret?: string
  webhookApiKey?: string
  webhookEnabled?: boolean
  
  // Voice Configuration
  voiceLanguage?: string
  voiceContinuous?: boolean
  voiceInterimResults?: boolean
  
  // Analytics Configuration
  analyticsEnabled?: boolean
  analyticsWebhookUrl?: string
  
  // Security Configuration
  enableEncryption?: boolean
  maxMessageLength?: number
  rateLimitWindow?: number
  rateLimitMaxRequests?: number
}

export const DEFAULT_CHAT_CONFIG: ChatConfig = {
  llmProvider: 'openai',
  llmApiKey: '',
  llmModel: 'gpt-3.5-turbo',
  
  webhookEnabled: false,
  webhookUrl: '',
  webhookSecret: '',
  webhookApiKey: '',
  
  voiceLanguage: 'en-US',
  voiceContinuous: true,
  voiceInterimResults: true,
  
  analyticsEnabled: true,
  analyticsWebhookUrl: '',
  
  enableEncryption: false,
  maxMessageLength: 1000,
  rateLimitWindow: 60000, // 1 minute
  rateLimitMaxRequests: 30
}

export function getChatConfig(): ChatConfig {
  // Load from environment variables or return defaults
  return {
    ...DEFAULT_CHAT_CONFIG,
    llmApiKey: process.env.NEXT_PUBLIC_LLM_API_KEY || '',
    llmProvider: (process.env.NEXT_PUBLIC_LLM_PROVIDER as any) || 'openai',
    llmModel: process.env.NEXT_PUBLIC_LLM_MODEL || 'gpt-3.5-turbo',
    webhookUrl: process.env.NEXT_PUBLIC_WEBHOOK_URL || '',
    webhookEnabled: process.env.NEXT_PUBLIC_WEBHOOK_ENABLED === 'true',
    analyticsEnabled: process.env.NEXT_PUBLIC_ANALYTICS_ENABLED !== 'false'
  }
}

export function validateChatConfig(config: ChatConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = []

  if (!config.llmApiKey) {
    errors.push('LLM API key is required')
  }

  if (config.webhookEnabled && !config.webhookUrl) {
    errors.push('Webhook URL is required when webhook is enabled')
  }

  if (config.maxMessageLength && config.maxMessageLength < 1) {
    errors.push('Max message length must be at least 1')
  }

  if (config.rateLimitWindow && config.rateLimitWindow < 1000) {
    errors.push('Rate limit window must be at least 1000ms')
  }

  if (config.rateLimitMaxRequests && config.rateLimitMaxRequests < 1) {
    errors.push('Rate limit max requests must be at least 1')
  }

  return {
    valid: errors.length === 0,
    errors
  }
}