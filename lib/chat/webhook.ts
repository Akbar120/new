import crypto from 'crypto'

export interface WebhookConfig {
  url: string
  secret?: string
  apiKey?: string
  retryAttempts?: number
  retryDelay?: number
  timeout?: number
}

export interface WebhookPayload {
  event: string
  timestamp: string
  data: any
  signature?: string
}

export interface ChatTranscript {
  sessionId: string
  startTime: string
  endTime: string
  messages: Array<{
    id: string
    role: 'user' | 'assistant' | 'system'
    content: string
    timestamp: string
  }>
  metadata?: {
    userAgent?: string
    ipAddress?: string
    totalMessages?: number
    duration?: number
  }
}

export class WebhookClient {
  private config: WebhookConfig

  constructor(config: WebhookConfig) {
    this.config = {
      retryAttempts: 3,
      retryDelay: 1000,
      timeout: 30000,
      ...config
    }
  }

  private generateSignature(payload: string): string {
    if (!this.config.secret) return ''
    
    return crypto
      .createHmac('sha256', this.config.secret)
      .update(payload)
      .digest('hex')
  }

  private async makeRequest(payload: WebhookPayload): Promise<Response> {
    const body = JSON.stringify(payload)
    const signature = this.generateSignature(body)

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'User-Agent': 'Chat-System-Webhook/1.0'
    }

    if (signature) {
      headers['X-Webhook-Signature'] = signature
    }

    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`
    }

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout!)

    try {
      const response = await fetch(this.config.url, {
        method: 'POST',
        headers,
        body,
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      return response
    } catch (error) {
      clearTimeout(timeoutId)
      throw error
    }
  }

  async sendWebhook(payload: WebhookPayload): Promise<void> {
    let lastError: Error | null = null
    
    for (let attempt = 0; attempt < this.config.retryAttempts!; attempt++) {
      try {
        const response = await this.makeRequest(payload)
        
        if (response.ok) {
          return // Success
        }
        
        throw new Error(`Webhook failed with status ${response.status}: ${response.statusText}`)
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        
        if (attempt < this.config.retryAttempts! - 1) {
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay! * Math.pow(2, attempt)))
        }
      }
    }
    
    throw lastError
  }

  async sendChatTranscript(transcript: ChatTranscript): Promise<void> {
    const payload: WebhookPayload = {
      event: 'chat.transcript',
      timestamp: new Date().toISOString(),
      data: transcript
    }

    await this.sendWebhook(payload)
  }

  static verifySignature(payload: string, signature: string, secret: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex')
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    )
  }
}

// Analytics utilities
export interface ChatAnalytics {
  totalSessions: number
  totalMessages: number
  averageSessionDuration: number
  averageMessagesPerSession: number
  voiceUsage: number
  textUsage: number
  errorRate: number
  userSatisfaction?: number
}

export class ChatAnalyticsCollector {
  private analytics: ChatAnalytics = {
    totalSessions: 0,
    totalMessages: 0,
    averageSessionDuration: 0,
    averageMessagesPerSession: 0,
    voiceUsage: 0,
    textUsage: 0,
    errorRate: 0
  }

  private sessions: Map<string, { startTime: number; messageCount: number; voiceUsed: boolean }> = new Map()

  startSession(sessionId: string): void {
    this.sessions.set(sessionId, {
      startTime: Date.now(),
      messageCount: 0,
      voiceUsed: false
    })
    this.analytics.totalSessions++
  }

  endSession(sessionId: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    const duration = Date.now() - session.startTime
    this.analytics.averageSessionDuration = 
      (this.analytics.averageSessionDuration * (this.analytics.totalSessions - 1) + duration) / 
      this.analytics.totalSessions

    this.analytics.averageMessagesPerSession = 
      (this.analytics.averageMessagesPerSession * (this.analytics.totalSessions - 1) + session.messageCount) / 
      this.analytics.totalSessions

    if (session.voiceUsed) {
      this.analytics.voiceUsage++
    } else {
      this.analytics.textUsage++
    }

    this.sessions.delete(sessionId)
  }

  recordMessage(sessionId: string, isVoice: boolean = false): void {
    const session = this.sessions.get(sessionId)
    if (session) {
      session.messageCount++
      if (isVoice) {
        session.voiceUsed = true
      }
    }
    this.analytics.totalMessages++
  }

  recordError(): void {
    const totalInteractions = this.analytics.totalMessages + this.analytics.totalSessions
    this.analytics.errorRate = (this.analytics.errorRate * (totalInteractions - 1) + 1) / totalInteractions
  }

  getAnalytics(): ChatAnalytics {
    return { ...this.analytics }
  }

  reset(): void {
    this.analytics = {
      totalSessions: 0,
      totalMessages: 0,
      averageSessionDuration: 0,
      averageMessagesPerSession: 0,
      voiceUsage: 0,
      textUsage: 0,
      errorRate: 0
    }
    this.sessions.clear()
  }
}