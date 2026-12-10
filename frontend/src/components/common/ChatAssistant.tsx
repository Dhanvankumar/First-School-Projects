import { Bot, GripHorizontal, GripVertical, Loader2, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router'
import { env } from '@/constants/env'
import { COURSE_CATALOG } from '@/features/courses/data/courseCatalog'
import { useUiStore } from '@/store/uiStore'

type ChatMessage = {
  id: number
  role: 'assistant' | 'user'
  text: string
  courseId?: string
  contactLink?: boolean
}

type ResizeStart = {
  axis: 'width' | 'height' | 'both'
  startX: number
  startY: number
  startWidth: number
  startHeight: number
}

// Keep in step with .chat-resizable-panel in globals.css.
const MIN_PANEL_WIDTH = 220
const MIN_PANEL_HEIGHT = 260
const MAX_PANEL_WIDTH = 576

function clampSize(size: number, min: number, max: number) {
  return Math.max(Math.min(min, max), Math.min(max, size))
}

const QUICK_PROMPTS = ['Explore courses', 'Are classes free?', 'How can I contact you?']
// Spring Boot streams the Claude reply as plain text; the API key stays on the server.
const CHAT_ENDPOINT = `${env.apiBaseUrl}/chat`

function findCourseId(text: string) {
  const normalized = text.toLowerCase()
  return COURSE_CATALOG.find((item) =>
    [item.title.toLowerCase(), item.id.toLowerCase()].some((term) => normalized.includes(term)),
  )?.id
}

function mentionsEnquiry(text: string) {
  return /enquiry|inquiry|contact/i.test(text)
}

async function streamAiReply(history: ChatMessage[], onText: (text: string) => void, signal: AbortSignal) {
  const response = await fetch(CHAT_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: history.map(({ role, text }) => ({ role, text })) }),
    signal,
  })
  if (!response.ok || !response.body) throw new Error(`Chat request failed: ${response.status}`)

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    text += decoder.decode(value, { stream: true })
    onText(text)
  }
  text += decoder.decode()
  onText(text)
  return text
}

function getReply(message: string): Omit<ChatMessage, 'id' | 'role'> {
  const normalized = message.toLowerCase()
  const course = COURSE_CATALOG.find((item) =>
    [item.title.toLowerCase(), item.id.toLowerCase()].some((term) => normalized.includes(term)),
  )

  if (course) {
    return {
      text: `${course.description} Open the course page to see its learning path.`,
      courseId: course.id,
    }
  }

  if (/free|class|fee|cost/.test(normalized)) {
    return {
      text: 'The reported open classes at NIT Ghat and Gandhi Maidan are free. Online course pages may show demo enrollment; no payment is processed here.',
    }
  }

  if (/contact|help|support|enquir/.test(normalized)) {
    return {
      text: 'You can send an enquiry using the contact form on the home page.',
      contactLink: true,
    }
  }

  if (/course|exam|study|upsc|bpsc|neet|jee|ssc/.test(normalized)) {
    return {
      text: `We have courses for ${COURSE_CATALOG.map((item) => item.title).join(', ')}. Ask about a course by name and I can point you to its details.`,
    }
  }

  return {
    text: 'I can help you explore courses, find information about classes, or reach the enquiry form. What would you like to know?',
  }
}

export function ChatAssistant() {
  const isOpen = useUiStore((s) => s.publicOverlay === 'chat')
  const setPublicOverlay = useUiStore((s) => s.setPublicOverlay)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 0,
      role: 'assistant',
      text: 'Hi! I’m Ganga Guide. Ask me about courses, classes, or getting in touch.',
    },
  ])
  const [isReplying, setIsReplying] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const nextMessageId = useRef(1)
  const inputRef = useRef<HTMLInputElement>(null)
  const messagesRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const resizeStart = useRef<ResizeStart | null>(null)
  const [panelSize, setPanelSize] = useState<{ width?: number; height?: number }>({})

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, isOpen])

  useEffect(() => () => abortRef.current?.abort(), [])

  async function sendMessage(value: string) {
    const text = value.trim()
    if (!text || isReplying) return

    const userMessage: ChatMessage = { id: nextMessageId.current++, role: 'user', text }
    const assistantMessageId = nextMessageId.current++
    // The greeting is UI-only; the conversation sent to the model starts with the visitor.
    const history = [...messages.slice(1), userMessage]
    const updateAssistant = (patch: Partial<ChatMessage>) =>
      setMessages((current) =>
        current.map((message) => (message.id === assistantMessageId ? { ...message, ...patch } : message)),
      )

    setMessages((current) => [...current, userMessage, { id: assistantMessageId, role: 'assistant', text: '' }])
    setInput('')
    setIsReplying(true)

    const controller = new AbortController()
    abortRef.current = controller
    try {
      const reply = await streamAiReply(history, (partial) => updateAssistant({ text: partial }), controller.signal)
      updateAssistant({
        text: reply.trim() || getReply(text).text,
        courseId: findCourseId(`${text} ${reply}`),
        contactLink: mentionsEnquiry(reply),
      })
    } catch (error) {
      if (controller.signal.aborted) return
      console.warn('Ganga Guide AI unavailable, using offline replies.', error)
      updateAssistant(getReply(text))
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setIsReplying(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendMessage(input)
  }

  function startResize(event: ReactPointerEvent<HTMLButtonElement>, axis: ResizeStart['axis']) {
    const panel = panelRef.current
    if (!panel) return

    event.preventDefault()
    const { width, height } = panel.getBoundingClientRect()
    resizeStart.current = {
      axis,
      startX: event.clientX,
      startY: event.clientY,
      startWidth: width,
      startHeight: height,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function resizePanel(event: ReactPointerEvent<HTMLButtonElement>) {
    const start = resizeStart.current
    if (!start) return

    // The panel is anchored bottom-right, so dragging left or up makes it larger.
    const width = clampSize(
      start.startWidth + start.startX - event.clientX,
      MIN_PANEL_WIDTH,
      Math.min(MAX_PANEL_WIDTH, window.innerWidth - 16),
    )
    const height = clampSize(
      start.startHeight + start.startY - event.clientY,
      MIN_PANEL_HEIGHT,
      window.innerHeight - 96,
    )

    setPanelSize((current) => ({
      width: start.axis === 'height' ? current.width : width,
      height: start.axis === 'width' ? current.height : height,
    }))
  }

  function stopResize() {
    resizeStart.current = null
  }

  return (
    <div className="fixed bottom-4 right-1 z-[70] flex flex-col items-end gap-3 sm:bottom-6 sm:right-2">
      <section
        aria-label="Ganga Guide chat"
        aria-modal="false"
        className={`chat-glass-panel chat-resizable-panel ${isOpen ? 'flex' : 'hidden'} relative h-[min(22rem,calc(100dvh-6rem))] w-[min(17.5rem,calc(100vw-2rem))] sm:h-[min(28rem,calc(100dvh-6rem))] sm:w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border text-slate-800 dark:text-[#ececec]`}
        ref={panelRef}
        role="dialog"
        style={{ width: panelSize.width, height: panelSize.height }}
      >
        <button
          aria-label="Resize chat width and height"
          className="absolute left-0 top-0 z-30 size-9 touch-none cursor-nwse-resize text-slate-500/70 hover:text-slate-700 dark:text-white/50 dark:hover:text-white"
          onPointerCancel={stopResize}
          onPointerDown={(event) => startResize(event, 'both')}
          onPointerMove={resizePanel}
          onPointerUp={stopResize}
          title="Drag this corner to resize"
          type="button"
        >
          <span aria-hidden className="absolute left-1.5 top-1.5 size-3 rounded-tl-lg border-l-2 border-t-2 border-current" />
        </button>
        <button
          aria-label="Resize chat width"
          className="absolute left-0 top-1/2 z-20 flex h-12 w-4 -translate-y-1/2 touch-none cursor-ew-resize items-center justify-center rounded-r-md border border-l-0 border-slate-500/15 bg-white/35 text-slate-500/70 hover:bg-white/70 hover:text-slate-700 dark:border-white/10 dark:bg-black/15 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
          onPointerCancel={stopResize}
          onPointerDown={(event) => startResize(event, 'width')}
          onPointerMove={resizePanel}
          onPointerUp={stopResize}
          title="Drag this side handle left or right to resize"
          type="button"
        >
          <GripVertical aria-hidden size={12} />
        </button>
        <button
          aria-label="Resize chat height"
          className="absolute left-1/2 top-0 z-20 hidden h-4 w-12 -translate-x-1/2 touch-none cursor-ns-resize items-center sm:flex justify-center rounded-b-md border border-t-0 border-slate-500/15 bg-white/35 text-slate-500/70 hover:bg-white/70 hover:text-slate-700 dark:border-white/10 dark:bg-black/15 dark:text-white/50 dark:hover:bg-white/10 dark:hover:text-white"
          onPointerCancel={stopResize}
          onPointerDown={(event) => startResize(event, 'height')}
          onPointerMove={resizePanel}
          onPointerUp={stopResize}
          title="Drag this top handle up or down to resize"
          type="button"
        >
          <GripHorizontal aria-hidden size={12} />
        </button>
          <header className="chat-glass-header flex shrink-0 items-center justify-between border-b border-slate-900/10 bg-white/10 px-4 py-2.5 sm:py-3 dark:border-white/10 dark:bg-white/[0.025]">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/70 text-slate-700 shadow-sm ring-1 ring-slate-900/5 dark:bg-white/10 dark:text-[#ececec] dark:ring-white/10">
                <Bot aria-hidden size={19} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">Ganga Guide</p>
                <p className="truncate text-xs text-slate-700 dark:text-white/70">Course &amp; site assistant</p>
              </div>
            </div>
            <button
              aria-label="Close chat"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-900/5 hover:text-slate-900 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
              onClick={() => setPublicOverlay('chat', false)}
              type="button"
            >
              <X aria-hidden size={18} />
            </button>
          </header>

          <div
            aria-live="polite"
            className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4"
            ref={messagesRef}
          >
            {messages.map((message) => (
              <div
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                key={message.id}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'rounded-br-md bg-[#dce6f4]/85 text-[#26364d] dark:bg-[#e5ebf3] dark:text-[#202123]'
                      : 'rounded-bl-md bg-white/50 text-slate-700 shadow-sm ring-1 ring-slate-900/[0.04] dark:bg-white/[0.07] dark:text-white/85'
                  }`}
                >
                  {message.text ? (
                    <p className="whitespace-pre-line">{message.text}</p>
                  ) : (
                    <p className="flex items-center gap-2 text-slate-500 dark:text-white/55">
                      <Loader2 aria-hidden className="animate-spin" size={14} />
                      Typing…
                    </p>
                  )}
                  {message.courseId && (
                    <Link
                      className="mt-2 inline-flex items-center gap-1 font-medium text-[#526176] underline underline-offset-4 hover:text-[#26364d] dark:text-[#c5d0df] dark:hover:text-white"
                      to={`/courses/${message.courseId}`}
                    >
                      View course
                    </Link>
                  )}
                  {message.contactLink && (
                    <a
                      className="mt-2 inline-block font-medium text-[#526176] underline underline-offset-4 hover:text-[#26364d] dark:text-[#c5d0df] dark:hover:text-white"
                      href="/#contact"
                    >
                      Go to enquiry form
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {messages.length === 1 && (
            <div className="flex shrink-0 gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:flex-wrap">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  className="shrink-0 whitespace-nowrap rounded-full border border-slate-900/10 bg-white/40 px-2.5 py-1.5 text-xs text-slate-700 transition hover:border-slate-900/20 hover:bg-white/65 hover:text-slate-900 dark:border-white/10 dark:bg-transparent dark:text-white/70 dark:hover:border-white/25 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  key={prompt}
                  disabled={isReplying}
                  onClick={() => sendMessage(prompt)}
                  type="button"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form className="flex shrink-0 items-center gap-2 border-t border-slate-900/10 p-2.5 sm:p-3 dark:border-white/10" onSubmit={handleSubmit}>
            <input
              aria-label="Type your message"
              autoComplete="off"
              className="h-10 min-w-0 flex-1 rounded-xl border border-slate-900/10 bg-white/35 px-3 text-sm text-slate-800 outline-none placeholder:text-slate-600 focus:border-slate-500/50 dark:border-white/10 dark:bg-black/20 dark:text-white dark:placeholder:text-white/60 dark:focus:border-white/30"
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask a question..."
              ref={inputRef}
              value={input}
            />
            <button
              aria-label="Send message"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={!input.trim() || isReplying}
              type="submit"
            >
              <Send aria-hidden size={16} />
            </button>
          </form>
      </section>

      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close Ganga Guide chat' : 'Open Ganga Guide chat'}
        className="chat-glass-launcher relative flex size-14 items-center justify-center rounded-full border border-white/80 bg-white/40 text-slate-700 shadow-xl shadow-slate-900/15 ring-1 ring-slate-900/5 backdrop-blur-xl transition hover:scale-105 hover:bg-white/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-slate-500 dark:border-white/15 dark:bg-[#e5ebf3]/70 dark:text-[#202123] dark:ring-white/10 dark:hover:bg-[#e5ebf3]"
        onClick={() => setPublicOverlay('chat', !isOpen)}
        type="button"
      >
        {isOpen ? <X aria-hidden size={22} /> : <MessageCircle aria-hidden size={23} />}
        {!isOpen && <Sparkles aria-hidden className="absolute -right-0.5 -top-0.5 text-slate-500 dark:text-white" size={13} />}
      </button>
    </div>
  )
}
