'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Copy, RefreshCw, Download } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'

interface PoemResponse {
  result: {
    poem: string
    style: string
    theme: string
    line_count: number
    word_count: number
    generation_timestamp: string
  }
  confidence: number
  metadata: {
    processing_time: string
    model_used: string
    style_validation: string
  }
}

interface PoemState extends PoemResponse {
  isLoading?: boolean
  error?: string
}

const POEM_STYLES = [
  { value: 'auto', label: 'Auto' },
  { value: 'haiku', label: 'Haiku' },
  { value: 'sonnet', label: 'Sonnet' },
  { value: 'free_verse', label: 'Free Verse' },
  { value: 'limerick', label: 'Limerick' },
]

const AGENT_ID = '68fbe6f7a39d463331e03343'

export default function HomePage() {
  const [topic, setTopic] = useState('')
  const [style, setStyle] = useState('auto')
  const [poemData, setPoemData] = useState<PoemState | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copyFeedback, setCopyFeedback] = useState(false)
  const copyTimeoutRef = useRef<NodeJS.Timeout>()

  const handleGeneratePoem = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!topic.trim()) {
      setError('Please enter a topic or theme')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const message = `Generate a ${style === 'auto' ? 'creative' : style} poem about "${topic.trim()}". Return ONLY valid JSON with this exact structure: {"result": {"poem": "...", "style": "${style}", "theme": "${topic}", "line_count": number, "word_count": number, "generation_timestamp": "ISO timestamp"}, "confidence": number, "metadata": {"processing_time": "time", "model_used": "model", "style_validation": "passed"}}`

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          agent_id: AGENT_ID,
          user_id: `user-${Date.now()}`,
          session_id: `session-${Date.now()}`,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate poem')
      }

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Failed to generate poem')
      }

      const poemJson = parseLLMJson(result.response, null)

      if (!poemJson || !poemJson.result) {
        throw new Error('Invalid response format')
      }

      setPoemData({
        ...poemJson,
        isLoading: false,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while generating the poem')
      setPoemData(null)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyPoem = () => {
    if (poemData?.result.poem) {
      navigator.clipboard.writeText(poemData.result.poem)
      setCopyFeedback(true)

      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current)
      }

      copyTimeoutRef.current = setTimeout(() => {
        setCopyFeedback(false)
      }, 2000)
    }
  }

  const handleDownloadPoem = () => {
    if (poemData?.result.poem) {
      const element = document.createElement('a')
      const file = new Blob([poemData.result.poem], { type: 'text/plain' })
      element.href = URL.createObjectURL(file)
      element.download = `poem-${Date.now()}.txt`
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
    }
  }

  const handleRegenerate = () => {
    if (topic.trim()) {
      handleGeneratePoem({ preventDefault: () => {} } as React.FormEvent)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-blue-100 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-serif font-bold text-slate-800 mb-2">
            Poem Generator
          </h1>
          <p className="text-slate-600 text-lg">
            Create original poems on any theme
          </p>
        </div>

        {/* Input Card */}
        <Card className="mb-8 shadow-lg border-0 bg-white">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-slate-700">Create Your Poem</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGeneratePoem} className="space-y-4">
              {/* Topic Input */}
              <div className="space-y-2">
                <label htmlFor="topic" className="block text-sm font-medium text-slate-700">
                  Topic or Theme
                </label>
                <Input
                  id="topic"
                  type="text"
                  placeholder="Enter a topic, theme, or subject"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  aria-label="Poem topic or theme"
                  className="border-slate-200 focus:border-teal-500 focus:ring-teal-200"
                />
              </div>

              {/* Style Select */}
              <div className="space-y-2">
                <label htmlFor="style" className="block text-sm font-medium text-slate-700">
                  Poem Style
                </label>
                <Select value={style} onValueChange={setStyle}>
                  <SelectTrigger id="style" aria-label="Select poem style" className="border-slate-200 focus:border-teal-500 focus:ring-teal-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {POEM_STYLES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm" role="alert" aria-live="polite">
                  {error}
                </div>
              )}

              {/* Generate Button */}
              <Button
                type="submit"
                disabled={isLoading || !topic.trim()}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2 h-auto transition-colors duration-200"
                aria-busy={isLoading}
              >
                {isLoading ? 'Generating...' : 'Generate Poem'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Poem Result Card */}
        {poemData && (
          <Card className="shadow-lg border-0 bg-white overflow-hidden animate-fadeIn">
            <CardHeader className="bg-gradient-to-r from-teal-50 to-blue-50 pb-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <CardTitle className="text-xl text-slate-700 mb-1">
                    {poemData.result.theme}
                  </CardTitle>
                  <p className="text-sm text-slate-600">
                    Style: <span className="font-semibold capitalize">{poemData.result.style}</span> | Lines: {poemData.result.line_count} | Words: {poemData.result.word_count}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {/* Poem Text */}
              <div
                className="font-serif text-lg leading-relaxed text-slate-800 whitespace-pre-wrap mb-6 p-4 bg-slate-50 rounded-lg border border-slate-200"
                aria-label="Generated poem"
              >
                {poemData.result.poem}
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 mb-6 p-3 bg-slate-50 rounded-lg">
                <div>
                  <p className="font-semibold text-slate-700">Processing Time</p>
                  <p>{poemData.metadata.processing_time}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Model</p>
                  <p className="truncate">{poemData.metadata.model_used}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Confidence</p>
                  <p>{(poemData.confidence * 100).toFixed(0)}%</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-700">Validation</p>
                  <p className="capitalize">{poemData.metadata.style_validation}</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <Button
                  onClick={handleCopyPoem}
                  variant="outline"
                  className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors duration-200"
                  aria-label={copyFeedback ? 'Copied!' : 'Copy poem to clipboard'}
                >
                  <Copy className="w-4 h-4 mr-2" />
                  {copyFeedback ? 'Copied!' : 'Copy'}
                </Button>
                <Button
                  onClick={handleRegenerate}
                  variant="outline"
                  className="flex-1 border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors duration-200"
                  aria-label="Regenerate poem with same theme and style"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Regenerate
                </Button>
                <Button
                  onClick={handleDownloadPoem}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white transition-colors duration-200"
                  aria-label="Download poem as text file"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!poemData && !error && (
          <div className="text-center py-12 text-slate-500">
            <p className="text-lg">
              Enter a topic and select a style to generate your poem
            </p>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}
