'use client'

import { useState } from 'react'
import { Settings, MessageSquare, Mic, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChatConfigPanel } from '@/src/components/chat/chat-config-panel'
import { ChatConfig, DEFAULT_CHAT_CONFIG } from '@/lib/chat/config'

export default function ChatDemoPage() {
  const [showConfig, setShowConfig] = useState(false)
  const [config, setConfig] = useState<ChatConfig>(DEFAULT_CHAT_CONFIG)

  const handleSaveConfig = async (newConfig: ChatConfig) => {
    setConfig(newConfig)
    // Here you would typically save to localStorage or API
    console.log('Configuration saved:', newConfig)
  }

  const features = [
    {
      title: "AI Integration",
      description: "Connect to OpenAI GPT, Anthropic Claude, Google Gemini, or OpenRouter",
      icon: <MessageSquare className="h-6 w-6" />
    },
    {
      title: "Voice Recognition",
      description: "Web Speech API integration for voice-to-text functionality",
      icon: <Mic className="h-6 w-6" />
    },
    {
      title: "Webhook Support",
      description: "Bi-directional webhook communication with secure authentication",
      icon: <Send className="h-6 w-6" />
    },
    {
      title: "Accessibility",
      description: "WCAG 2.1 AA compliant with full keyboard navigation",
      icon: <Settings className="h-6 w-6" />
    }
  ]

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">AI Chat Assistant</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Experience our comprehensive chat feature with AI integration, voice recognition, 
          webhooks, and full accessibility support.
        </p>
      </div>

      {/* Features Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {features.map((feature, index) => (
          <Card key={index} className="text-center">
            <CardHeader>
              <div className="mx-auto mb-4 p-3 bg-primary/10 rounded-full w-fit">
                {feature.icon}
              </div>
              <CardTitle className="text-lg">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>{feature.description}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Configuration Section */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-semibold">Configuration</h2>
          <Button onClick={() => setShowConfig(!showConfig)}>
            <Settings className="mr-2 h-4 w-4" />
            {showConfig ? 'Hide' : 'Show'} Configuration
          </Button>
        </div>

        {showConfig && (
          <ChatConfigPanel
            currentConfig={config}
            onSave={handleSaveConfig}
            className="mb-8"
          />
        )}
      </div>

      {/* Usage Instructions */}
      <div className="grid md:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Getting Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">1. Configure AI Provider</h4>
              <p className="text-sm text-muted-foreground">
                Set up your preferred AI provider (OpenAI, Anthropic, Gemini, or OpenRouter) 
                by adding your API key in the configuration panel.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">2. Enable Features</h4>
              <p className="text-sm text-muted-foreground">
                Configure voice recognition, webhooks, and analytics according to your needs.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">3. Start Chatting</h4>
              <p className="text-sm text-muted-foreground">
                Click the chat button in the bottom right corner to open the chat interface.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Features Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Text Chat</h4>
              <p className="text-sm text-muted-foreground">
                Type messages and receive AI responses with conversation history.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Voice Input</h4>
              <p className="text-sm text-muted-foreground">
                Use the microphone button to speak your messages instead of typing.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Webhook Integration</h4>
              <p className="text-sm text-muted-foreground">
                Send chat transcripts to external systems and receive commands.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Analytics</h4>
              <p className="text-sm text-muted-foreground">
                Track usage metrics and chat performance statistics.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Technical Specifications */}
      <Card className="mt-12">
        <CardHeader>
          <CardTitle>Technical Specifications</CardTitle>
          <CardDescription>
            Implementation details and success criteria
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <h4 className="font-semibold mb-4">Success Criteria</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Seamless switching between text and voice input
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Sub-second response times for LLM replies
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  99.9% webhook delivery reliability
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  Full mobile responsiveness
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  WCAG 2.1 AA accessibility compliance
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Implementation Details</h4>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  React hooks for state management
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  TypeScript for type safety
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  Next.js API routes for backend
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  Tailwind CSS for styling
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  Comprehensive test coverage
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Note about AI Configuration */}
      <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-4 h-4 bg-yellow-500 rounded-full" />
          <h4 className="font-semibold text-yellow-800">AI Configuration Required</h4>
        </div>
        <p className="text-sm text-yellow-700">
          The chat feature is currently using mock responses. To enable real AI functionality, 
          please configure an AI provider in the configuration panel above by adding your API key.
        </p>
      </div>
    </div>
  )
}