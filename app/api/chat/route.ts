import { NextRequest, NextResponse } from 'next/server'
import { LLMService } from '@/lib/chat/llm-service'
import { getChatConfig } from '@/lib/chat/config'
import { WebhookClient } from '@/lib/chat/webhook'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { messages, sessionId } = body

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      )
    }

    const config = getChatConfig()
    
    if (!config.llmApiKey) {
      return NextResponse.json(
        { error: 'AI service is not configured. Please set up an AI provider.' },
        { status: 503 }
      )
    }

    const llmService = new LLMService(config)
    
    try {
      const response = await llmService.sendMessage(messages)
      
      // Send analytics webhook if configured
      if (config.webhookEnabled && config.analyticsWebhookUrl) {
        try {
          const analyticsClient = new WebhookClient({
            url: config.analyticsWebhookUrl,
            secret: config.webhookSecret,
            apiKey: config.webhookApiKey
          })
          
          await analyticsClient.sendWebhook({
            event: 'chat.message.sent',
            timestamp: new Date().toISOString(),
            data: {
              sessionId,
              messageCount: messages.length,
              model: response.model,
              usage: response.usage
            }
          })
        } catch (webhookError) {
          console.error('Failed to send analytics webhook:', webhookError)
        }
      }
      
      return NextResponse.json({
        content: response.content,
        usage: response.usage,
        model: response.model
      })
    } catch (llmError) {
      console.error('LLM API error:', llmError)
      
      if (llmError instanceof Error && llmError.message.includes('rate limit')) {
        return NextResponse.json(
          { error: 'Rate limit exceeded. Please try again later.' },
          { status: 429 }
        )
      }
      
      return NextResponse.json(
        { error: 'AI service temporarily unavailable. Please try again.' },
        { status: 503 }
      )
    }
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET() {
  const config = getChatConfig()
  
  return NextResponse.json({
    configured: !!config.llmApiKey,
    provider: config.llmProvider,
    model: config.llmModel,
    webhookEnabled: config.webhookEnabled,
    analyticsEnabled: config.analyticsEnabled
  })
}