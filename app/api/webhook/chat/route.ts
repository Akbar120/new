import { NextRequest, NextResponse } from 'next/server'
import { WebhookClient } from '@/lib/chat/webhook'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('X-Webhook-Signature')
    const body = await request.text()
    
    // Verify webhook signature if secret is configured
    const webhookSecret = process.env.WEBHOOK_SECRET
    if (webhookSecret && signature) {
      const isValid = WebhookClient.verifySignature(body, signature, webhookSecret)
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid webhook signature' },
          { status: 401 }
        )
      }
    }

    let payload
    try {
      payload = JSON.parse(body)
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON payload' },
        { status: 400 }
      )
    }

    const { event, data } = payload

    if (!event) {
      return NextResponse.json(
        { error: 'Event type is required' },
        { status: 400 }
      )
    }

    // Process different webhook events
    switch (event) {
      case 'chat.response':
        // Handle incoming chat responses from external systems
        await handleChatResponse(data)
        break
        
      case 'chat.command':
        // Handle commands from external systems
        await handleChatCommand(data)
        break
        
      case 'analytics.data':
        // Handle analytics data from external systems
        await handleAnalyticsData(data)
        break
        
      default:
        console.log(`Received unknown webhook event: ${event}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Webhook processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleChatResponse(data: any) {
  // Process incoming chat response from external system
  console.log('Processing chat response:', data)
  
  // Here you would typically:
  // 1. Validate the response data
  // 2. Update your chat state/database
  // 3. Notify connected clients
  // 4. Handle any business logic
  
  if (data.sessionId && data.message) {
    // Store the response for the specific session
    console.log(`Storing response for session ${data.sessionId}:`, data.message)
  }
}

async function handleChatCommand(data: any) {
  // Process incoming command from external system
  console.log('Processing chat command:', data)
  
  // Handle different command types
  switch (data.command) {
    case 'clear_history':
      // Clear chat history for specific session
      console.log(`Clearing history for session ${data.sessionId}`)
      break
      
    case 'update_config':
      // Update chat configuration
      console.log('Updating chat configuration:', data.config)
      break
      
    case 'send_notification':
      // Send notification to user
      console.log(`Sending notification: ${data.notification}`)
      break
      
    default:
      console.log(`Unknown command: ${data.command}`)
  }
}

async function handleAnalyticsData(data: any) {
  // Process incoming analytics data
  console.log('Processing analytics data:', data)
  
  // Store analytics data, update metrics, etc.
  if (data.metrics) {
    console.log('Updating analytics metrics:', data.metrics)
  }
}