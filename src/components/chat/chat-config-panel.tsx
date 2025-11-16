'use client'

import { useState } from 'react'
import { Settings, Save, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChatConfig, validateChatConfig } from '@/lib/chat/config'

interface ChatConfigPanelProps {
  currentConfig: ChatConfig
  onSave: (config: ChatConfig) => void
  className?: string
}

export function ChatConfigPanel({ currentConfig, onSave, className }: ChatConfigPanelProps) {
  const [config, setConfig] = useState<ChatConfig>(currentConfig)
  const [validation, setValidation] = useState<{ valid: boolean; errors: string[] }>({ valid: true, errors: [] })
  const [isSaving, setIsSaving] = useState(false)

  const handleSave = async () => {
    setIsSaving(true)
    
    const validationResult = validateChatConfig(config)
    setValidation(validationResult)
    
    if (validationResult.valid) {
      try {
        await onSave(config)
      } catch (error) {
        console.error('Failed to save configuration:', error)
      }
    }
    
    setIsSaving(false)
  }

  const handleReset = () => {
    setConfig(currentConfig)
    setValidation({ valid: true, errors: [] })
  }

  const updateConfig = (updates: Partial<ChatConfig>) => {
    const newConfig = { ...config, ...updates }
    setConfig(newConfig)
    setValidation(validateChatConfig(newConfig))
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Chat Configuration
        </CardTitle>
        <CardDescription>
          Configure your AI chat assistant settings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* LLM Configuration */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">AI Provider</h3>
          
          <div className="space-y-2">
            <Label htmlFor="llm-provider">Provider</Label>
            <Select
              value={config.llmProvider}
              onValueChange={(value) => updateConfig({ llmProvider: value as any })}
            >
              <SelectTrigger id="llm-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="openai">OpenAI GPT</SelectItem>
                <SelectItem value="anthropic">Anthropic Claude</SelectItem>
                <SelectItem value="gemini">Google Gemini</SelectItem>
                <SelectItem value="openrouter">OpenRouter</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="llm-api-key">API Key</Label>
            <Input
              id="llm-api-key"
              type="password"
              placeholder="Enter your API key"
              value={config.llmApiKey}
              onChange={(e) => updateConfig({ llmApiKey: e.target.value })}
              aria-describedby="api-key-help"
            />
            <p id="api-key-help" className="text-sm text-muted-foreground">
              Your API key is stored securely and never shared
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="llm-model">Model</Label>
            <Input
              id="llm-model"
              placeholder="e.g., gpt-3.5-turbo"
              value={config.llmModel || ''}
              onChange={(e) => updateConfig({ llmModel: e.target.value })}
            />
          </div>
        </div>

        {/* Voice Configuration */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Voice Recognition</h3>
          
          <div className="space-y-2">
            <Label htmlFor="voice-language">Language</Label>
            <Input
              id="voice-language"
              placeholder="e.g., en-US"
              value={config.voiceLanguage || ''}
              onChange={(e) => updateConfig({ voiceLanguage: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="voice-continuous">Continuous Recognition</Label>
            <Switch
              id="voice-continuous"
              checked={config.voiceContinuous || false}
              onCheckedChange={(checked) => updateConfig({ voiceContinuous: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="voice-interim">Show Interim Results</Label>
            <Switch
              id="voice-interim"
              checked={config.voiceInterimResults || false}
              onCheckedChange={(checked) => updateConfig({ voiceInterimResults: checked })}
            />
          </div>
        </div>

        {/* Webhook Configuration */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Webhooks</h3>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="webhook-enabled">Enable Webhooks</Label>
            <Switch
              id="webhook-enabled"
              checked={config.webhookEnabled || false}
              onCheckedChange={(checked) => updateConfig({ webhookEnabled: checked })}
            />
          </div>

          {config.webhookEnabled && (
            <>
              <div className="space-y-2">
                <Label htmlFor="webhook-url">Webhook URL</Label>
                <Input
                  id="webhook-url"
                  placeholder="https://your-webhook-endpoint.com/webhook"
                  value={config.webhookUrl || ''}
                  onChange={(e) => updateConfig({ webhookUrl: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="webhook-secret">Webhook Secret (Optional)</Label>
                <Input
                  id="webhook-secret"
                  type="password"
                  placeholder="Enter webhook secret for HMAC verification"
                  value={config.webhookSecret || ''}
                  onChange={(e) => updateConfig({ webhookSecret: e.target.value })}
                />
              </div>
            </>
          )}
        </div>

        {/* Analytics Configuration */}
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">Analytics</h3>
          
          <div className="flex items-center justify-between">
            <Label htmlFor="analytics-enabled">Enable Analytics</Label>
            <Switch
              id="analytics-enabled"
              checked={config.analyticsEnabled || false}
              onCheckedChange={(checked) => updateConfig({ analyticsEnabled: checked })}
            />
          </div>
        </div>

        {/* Validation Errors */}
        {validation.errors.length > 0 && (
          <div className="rounded-md bg-destructive/10 p-3" role="alert">
            <h4 className="text-sm font-medium text-destructive">Configuration Errors:</h4>
            <ul className="mt-1 text-sm text-destructive list-disc list-inside">
              {validation.errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button onClick={handleSave} disabled={isSaving || !validation.valid} className="flex-1">
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Configuration
              </>
            )}
          </Button>
          
          <Button variant="outline" onClick={handleReset} disabled={isSaving}>
            <RotateCcw className="mr-2 h-4 w-4" />
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}