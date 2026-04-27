import { router } from '@inertiajs/react';
import { echo } from '@laravel/echo-react';
import { useEffect, useRef, useState } from 'react';
import { message as chatMessage } from '@/actions/App/Http/Controllers/ChatController';
import { show as chatShow } from '@/routes/chat';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useActiveAgent } from '@/hooks/use-active-agent';
import { useAiModel } from '@/hooks/use-ai-model';
import { AlertCircle, AudioLines, Brain, CheckCircle2, ChevronDown, Download, Eye, FileImage, FileText, Loader2, Mic, PencilLine, Plus, RefreshCw, SendHorizontal, Sparkles, Square, Terminal, User, Wrench, X, XCircle } from 'lucide-react';

function stripToolCalls(content: string): string {
    return content.replace(/<function\/[^>]+>[\s\S]*?<\/function>/g, '').trim();
}

type ActivityItem = {
    toolId: string;
    toolName: string;
    arguments: Record<string, unknown>;
    result?: string;
    successful?: boolean;
    error?: string;
};

function formatToolArgs(args: Record<string, unknown>): string {
    const first = Object.values(args)[0];
    if (typeof first === 'string') return first.slice(0, 40) + (first.length > 40 ? '…' : '');
    return '';
}

function agentKeyToLabel(key: string): string {
    return key.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const agentBubbleMap: Record<string, { bg: string; text: string; accent: string }> = {
    programmer:        { bg: 'bg-blue-500/10',   text: 'text-foreground', accent: 'border-l-2 border-blue-400/50' },
    tech_support:      { bg: 'bg-cyan-500/10',    text: 'text-foreground', accent: 'border-l-2 border-cyan-400/50' },
    creative_director: { bg: 'bg-purple-500/10',  text: 'text-foreground', accent: 'border-l-2 border-purple-400/50' },
    sales_coach:       { bg: 'bg-green-500/10',   text: 'text-foreground', accent: 'border-l-2 border-green-400/50' },
    agent_builder:     { bg: 'bg-orange-500/10',  text: 'text-foreground', accent: 'border-l-2 border-orange-400/50' },
    q_a_inspector:     { bg: 'bg-rose-500/10',    text: 'text-foreground', accent: 'border-l-2 border-rose-400/50' },
    polymath:          { bg: 'bg-muted',           text: 'text-foreground', accent: '' },
};

function agentBubbleClass(agentKey?: string): string {
    const style = agentKey ? (agentBubbleMap[agentKey] ?? agentBubbleMap.polymath) : agentBubbleMap.polymath;
    return `${style.bg} ${style.text} ${style.accent}`.trim();
}

const agentColorMap: Record<string, { dot: string; icon: string; label: string; header: string }> = {
    programmer:        { dot: 'bg-blue-500/20 text-blue-500',   icon: 'text-blue-500',   label: 'text-blue-600 dark:text-blue-400',   header: 'text-blue-500/70' },
    tech_support:      { dot: 'bg-cyan-500/20 text-cyan-500',   icon: 'text-cyan-500',   label: 'text-cyan-600 dark:text-cyan-400',   header: 'text-cyan-500/70' },
    creative_director: { dot: 'bg-purple-500/20 text-purple-500', icon: 'text-purple-500', label: 'text-purple-600 dark:text-purple-400', header: 'text-purple-500/70' },
    sales_coach:       { dot: 'bg-green-500/20 text-green-500',  icon: 'text-green-500',  label: 'text-green-600 dark:text-green-400',  header: 'text-green-500/70' },
    agent_builder:     { dot: 'bg-orange-500/20 text-orange-500', icon: 'text-orange-500', label: 'text-orange-600 dark:text-orange-400', header: 'text-orange-500/70' },
    q_a_inspector:     { dot: 'bg-rose-500/20 text-rose-500',   icon: 'text-rose-500',   label: 'text-rose-600 dark:text-rose-400',   header: 'text-rose-500/70' },
    polymath:          { dot: 'bg-muted-foreground/20 text-muted-foreground', icon: 'text-muted-foreground', label: 'text-foreground/70', header: 'text-muted-foreground/60' },
};

function agentColor(key?: string) {
    return key ? (agentColorMap[key] ?? agentColorMap.polymath) : agentColorMap.polymath;
}

function PipelineStep({ item, index, parentAgentKey }: { item: ActivityItem; index: number; parentAgentKey?: string }) {
    const [expanded, setExpanded] = useState(false);
    const isPending = item.successful === undefined;
    const isFailed = item.successful === false;

    if (item.toolName === 'InvokeAgent') {
        const invokedKey = typeof item.arguments.agent_key === 'string' ? item.arguments.agent_key : '';
        const agentMessage = typeof item.arguments.message === 'string' ? item.arguments.message : '';
        const agentLabel = invokedKey ? agentKeyToLabel(invokedKey) : 'Agent';
        const colors = agentColor(invokedKey);
        return (
            <div className="flex gap-2">
                <div className="flex flex-col items-center">
                    <div className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isPending ? 'bg-muted-foreground/20 text-muted-foreground' : isFailed ? 'bg-red-500/15 text-red-500' : colors.dot}`}>
                        {index + 1}
                    </div>
                    <div className="mt-1 w-px flex-1 bg-muted-foreground/15" />
                </div>
                <div className="mb-2 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        {isPending ? <Loader2 className="size-3 animate-spin text-muted-foreground" /> : isFailed ? <XCircle className="size-3 text-red-500" /> : <CheckCircle2 className={`size-3 ${colors.icon}`} />}
                        <span className={`text-[11px] font-semibold ${colors.label}`}>{agentLabel}</span>
                        <span className="text-[10px] text-muted-foreground">via InvokeAgent</span>
                    </div>
                    {agentMessage && (
                        <p className="mt-1 text-[10px] leading-snug text-muted-foreground line-clamp-1 italic">"{agentMessage.slice(0, 80)}{agentMessage.length > 80 ? '…' : ''}"</p>
                    )}
                    {item.result && (
                        <div className="mt-1.5">
                            <button
                                type="button"
                                onClick={() => setExpanded((v) => !v)}
                                className="flex items-center gap-0.5 text-[10px] text-muted-foreground hover:text-foreground"
                            >
                                <ChevronDown className={`size-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                                {expanded ? 'Sembunyikan respons' : 'Lihat respons'}
                            </button>
                            {expanded && (
                                <div className="mt-1.5 rounded-md bg-background/60 px-2.5 py-2 text-[11px] leading-relaxed text-foreground/80 whitespace-pre-wrap border border-muted-foreground/10">
                                    {item.result}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (item.toolName === 'ExecuteArtisan') {
        const cmd = typeof item.arguments.command === 'string' ? item.arguments.command : '';
        const arg = typeof item.arguments.argument === 'string' ? item.arguments.argument : '';
        return (
            <div className="flex gap-2">
                <div className="flex flex-col items-center">
                    <div className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isPending ? 'bg-muted-foreground/20 text-muted-foreground' : isFailed ? 'bg-red-500/15 text-red-500' : 'bg-emerald-500/15 text-emerald-600'}`}>
                        {index + 1}
                    </div>
                    <div className="mt-1 w-px flex-1 bg-muted-foreground/15" />
                </div>
                <div className="mb-2 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        {isPending ? <Loader2 className="size-3 animate-spin text-muted-foreground" /> : isFailed ? <XCircle className="size-3 text-red-500" /> : <CheckCircle2 className="size-3 text-emerald-500" />}
                        <Terminal className="size-3 text-muted-foreground" />
                        <code className="text-[11px] font-mono font-medium text-foreground/90">php artisan {cmd}{arg ? ` ${arg}` : ''}</code>
                    </div>
                    {item.result && (
                        <div className="mt-1.5">
                            <button
                                type="button"
                                onClick={() => setExpanded((v) => !v)}
                                className="flex items-center gap-0.5 text-[10px] text-muted-foreground hover:text-foreground"
                            >
                                <ChevronDown className={`size-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                                {expanded ? 'Sembunyikan output' : 'Lihat output'}
                            </button>
                            {expanded && (
                                <div className="mt-1.5 rounded-md bg-black/5 dark:bg-white/5 px-2.5 py-2 text-[10px] font-mono leading-relaxed text-foreground/70 whitespace-pre-wrap border border-muted-foreground/10">
                                    {item.result}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (item.toolName === 'CreateTool' || item.toolName === 'CreateAgent') {
        const className = typeof item.arguments.class_name === 'string' ? item.arguments.class_name : '';
        const desc = typeof item.arguments.description === 'string' ? item.arguments.description : '';
        return (
            <div className="flex gap-2">
                <div className="flex flex-col items-center">
                    <div className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isPending ? 'bg-muted-foreground/20 text-muted-foreground' : isFailed ? 'bg-red-500/15 text-red-500' : 'bg-violet-500/15 text-violet-600'}`}>
                        {index + 1}
                    </div>
                    <div className="mt-1 w-px flex-1 bg-muted-foreground/15" />
                </div>
                <div className="mb-2 min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                        {isPending ? <Loader2 className="size-3 animate-spin text-muted-foreground" /> : isFailed ? <XCircle className="size-3 text-red-500" /> : <CheckCircle2 className="size-3 text-violet-500" />}
                        <Wrench className="size-3 text-muted-foreground" />
                        <span className="text-[11px] font-semibold text-foreground/90">{item.toolName}</span>
                        {className && <code className="text-[10px] font-mono text-violet-600 dark:text-violet-400">{className}</code>}
                    </div>
                    {desc && <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">{desc.slice(0, 100)}{desc.length > 100 ? '…' : ''}</p>}
                    {item.result && <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">{item.result.slice(0, 120)}{item.result.length > 120 ? '…' : ''}</p>}
                </div>
            </div>
        );
    }

    return (
        <div className="flex gap-2">
            <div className="flex flex-col items-center">
                <div className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isPending ? 'bg-muted-foreground/20 text-muted-foreground' : isFailed ? 'bg-red-500/15 text-red-500' : 'bg-muted-foreground/20 text-foreground/60'}`}>
                    {index + 1}
                </div>
                <div className="mt-1 w-px flex-1 bg-muted-foreground/15" />
            </div>
            <div className="mb-2 min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                    {isPending ? <Loader2 className="size-3 animate-spin text-muted-foreground" /> : isFailed ? <XCircle className="size-3 text-red-500" /> : <CheckCircle2 className="size-3 text-muted-foreground" />}
                    <Wrench className="size-3 text-muted-foreground" />
                    <span className="text-[11px] font-medium text-foreground/80">{item.toolName}</span>
                    {Object.keys(item.arguments).length > 0 && isPending && (
                        <span className="text-[10px] text-muted-foreground">({formatToolArgs(item.arguments)})</span>
                    )}
                </div>
                {item.result && !isFailed && (
                    <p className="mt-0.5 text-[10px] text-muted-foreground leading-snug">
                        {String(item.result).slice(0, 120)}{String(item.result).length > 120 ? '…' : ''}
                    </p>
                )}
                {isFailed && item.error && <p className="mt-0.5 text-[10px] text-red-400 leading-snug">{item.error}</p>}
            </div>
        </div>
    );
}

export type Message = {
    id: string;
    role: string;
    content: string;
    time: string;
    error?: string;
    attachments?: Array<{ id: string; label: string; kind: 'image' | 'file'; previewUrl?: string }>;
    activity?: ActivityItem[];
    meta?: {
        provider?: string;
        model?: string;
        agentKey?: string;
        promptTokens?: number;
        completionTokens?: number;
        reasoning?: string;
    };
};

interface ChatViewProps {
    initialMessages?: Message[];
    redirectAfterFirstMessage?: string;
    autoSubmitMessage?: string;
    resumeMessage?: string;
    conversationId?: string;
}

const contextCards = [
    {
        id: 'growth-14d',
        title: 'Growth Sprint 14 Hari',
        description: 'Fokus eksperimen cepat untuk aktivasi dan konversi.',
        prompt: 'Fokus pada prioritas growth 14 hari untuk peningkatan aktivasi dan konversi.',
        image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=60',
    },
    {
        id: 'onboarding-audit',
        title: 'Audit Onboarding',
        description: 'Cari bottleneck dari signup ke first value.',
        prompt: 'Analisa funnel onboarding dari signup sampai first value dan sarankan perbaikannya.',
        image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=60',
    },
    {
        id: 'retention-winback',
        title: 'Retention & Win-back',
        description: 'Strategi lifecycle untuk churn risk dan reaktivasi.',
        prompt: 'Susun strategi retention dan win-back untuk user dengan risiko churn tinggi.',
        image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=60',
    },
];

export default function ChatView({ initialMessages = [], redirectAfterFirstMessage, autoSubmitMessage, resumeMessage, conversationId }: ChatViewProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [composerValue, setComposerValue] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { model } = useAiModel();
    const { setAgent } = useActiveAgent();
    const [addedItems, setAddedItems] = useState<Array<{ id: string; label: string; kind: 'image' | 'file' | 'context'; file?: File }>>([]); 
    const [contextMenu, setContextMenu] = useState({
        open: false,
        x: 0,
        y: 0,
        messageId: null as string | null,
        content: '',
    });
    const [contextDialogOpen, setContextDialogOpen] = useState(false);
    const [selectedContextId, setSelectedContextId] = useState<string | null>(null);
    const [loadedContext, setLoadedContext] = useState('');
    const imageInputRef = useRef<HTMLInputElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const composerRef = useRef<HTMLDivElement | null>(null);
    const composerInputRef = useRef<HTMLInputElement | null>(null);
    const chatContainerRef = useRef<HTMLDivElement | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const streamingMessageIdRef = useRef<string | null>(null);
    const activeChannelRef = useRef<string | null>(null);
    const conversationIdRef = useRef<string | null>(conversationId ?? null);
    const autoSubmitFiredRef = useRef(false);
    const [chatBubbleMaxWidth, setChatBubbleMaxWidth] = useState(0);
    const [previewImage, setPreviewImage] = useState<{ src: string; label: string } | null>(null);

    useEffect(() => {
        const element = chatContainerRef.current;
        if (!element) return;
        const updateWidth = () => setChatBubbleMaxWidth(Math.floor(element.clientWidth * 0.6));
        updateWidth();
        const observer = new ResizeObserver(updateWidth);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, [messages]);

    useEffect(() => {
        composerInputRef.current?.focus();
    }, []);

    useEffect(() => {
        if (!autoSubmitMessage || autoSubmitFiredRef.current) return;
        autoSubmitFiredRef.current = true;

        const streamingId = `streaming-${Date.now()}`;
        streamingMessageIdRef.current = streamingId;

        setMessages((current) => [
            ...current,
            {
                id: streamingId,
                role: 'assistant' as const,
                content: '',
                time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
            },
        ]);

        setIsLoading(true);

        fetch(chatMessage.url(), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(
                    document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
                ),
            },
            body: JSON.stringify({ message: autoSubmitMessage, model, conversation_id: null }),
        })
            .then((res) => res.json())
            .then((data: { channel: string; conversation_id: string; agent_key: string }) => {
                activeChannelRef.current = data.channel;
                conversationIdRef.current = data.conversation_id;

                window.history.replaceState(null, '', chatShow.url(data.conversation_id));

                setAgent({ key: data.agent_key, name: agentKeyToLabel(data.agent_key) });
                setMessages((current) =>
                    current.map((m) =>
                        m.id === streamingId ? { ...m, meta: { ...m.meta, agentKey: data.agent_key } } : m,
                    ),
                );

                const channel = echo().private(data.channel);

                channel.listen('.stream_start', (event: { provider: string; model: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, provider: event.provider, model: event.model } } : m,
                        ),
                    );
                });

                channel.listen('.text_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, content: m.content + event.delta } : m,
                        ),
                    );
                });

                channel.listen('.stream_end', (event: { usage: { prompt_tokens: number; completion_tokens: number } }) => {
                    setMessages((current) => current
                        .filter((m) => !(m.id === streamingId && m.content === ''))
                        .map((m) => m.id === streamingId ? { ...m, meta: { ...m.meta, promptTokens: event.usage.prompt_tokens, completionTokens: event.usage.completion_tokens } } : m)
                    );
                    setIsLoading(false);
                    echo().leave(data.channel);
                    activeChannelRef.current = null;
                    streamingMessageIdRef.current = null;
                    composerInputRef.current?.focus();
                });

                channel.listen('.tool_call', (event: { tool_id: string; tool_name: string; arguments: Record<string, unknown> }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: [...(m.activity ?? []), { toolId: event.tool_id, toolName: event.tool_name, arguments: event.arguments }] }
                                : m,
                        ),
                    );
                });

                channel.listen('.tool_result', (event: { tool_id: string; tool_name: string; result: string; successful: boolean; error?: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: (m.activity ?? []).map((item) => item.toolId === event.tool_id ? { ...item, result: event.result, successful: event.successful, error: event.error } : item) }
                                : m,
                        ),
                    );
                });

                channel.listen('.reasoning_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, reasoning: (m.meta?.reasoning ?? '') + event.delta } } : m,
                        ),
                    );
                });

                channel.listen('.error', (event: { message: string; recoverable: boolean }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, content: m.content, error: event.recoverable ? undefined : event.message }
                                : m,
                        ),
                    );
                    if (!event.recoverable) {
                        setIsLoading(false);
                        echo().leave(data.channel);
                        activeChannelRef.current = null;
                        streamingMessageIdRef.current = null;
                    }
                });

                channel.listen('.tool_use_failed', () => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, error: 'Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.' } : m,
                        ),
                    );
                    setIsLoading(false);
                    composerInputRef.current?.focus();
                    setTimeout(() => {
                        if (activeChannelRef.current === data.channel) {
                            echo().leave(data.channel);
                            activeChannelRef.current = null;
                            streamingMessageIdRef.current = null;
                        }
                    }, 5000);
                });
            })
            .catch(() => {
                setMessages((current) => current.filter((m) => m.id !== streamingId));
                setIsLoading(false);
                streamingMessageIdRef.current = null;
            });
    }, []);

    useEffect(() => {
        if (!resumeMessage || !conversationId) return;

        const streamingId = `streaming-${Date.now()}`;
        streamingMessageIdRef.current = streamingId;

        setMessages((current) => [
            ...current,
            {
                id: streamingId,
                role: 'assistant' as const,
                content: '',
                time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
            },
        ]);

        setIsLoading(true);

        fetch(`/chat/${conversationId}/resume`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? ''),
            },
            body: JSON.stringify({ model }),
        })
            .then((res) => res.json())
            .then((data: { channel: string; conversation_id: string; agent_key: string }) => {
                activeChannelRef.current = data.channel;
                conversationIdRef.current = data.conversation_id;

                setAgent({ key: data.agent_key, name: agentKeyToLabel(data.agent_key) });
                setMessages((current) =>
                    current.map((m) =>
                        m.id === streamingId ? { ...m, meta: { ...m.meta, agentKey: data.agent_key } } : m,
                    ),
                );

                const channel = echo().private(data.channel);

                channel.listen('.stream_start', (event: { provider: string; model: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, provider: event.provider, model: event.model } } : m,
                        ),
                    );
                });

                channel.listen('.text_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, content: m.content + event.delta } : m,
                        ),
                    );
                });

                channel.listen('.stream_end', (event: { usage: { prompt_tokens: number; completion_tokens: number } }) => {
                    setMessages((current) => current
                        .filter((m) => !(m.id === streamingId && m.content === ''))
                        .map((m) => m.id === streamingId ? { ...m, meta: { ...m.meta, promptTokens: event.usage.prompt_tokens, completionTokens: event.usage.completion_tokens } } : m)
                    );
                    setIsLoading(false);
                    echo().leave(data.channel);
                    activeChannelRef.current = null;
                    streamingMessageIdRef.current = null;
                    composerInputRef.current?.focus();
                });

                channel.listen('.tool_call', (event: { tool_id: string; tool_name: string; arguments: Record<string, unknown> }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: [...(m.activity ?? []), { toolId: event.tool_id, toolName: event.tool_name, arguments: event.arguments }] }
                                : m,
                        ),
                    );
                });

                channel.listen('.tool_result', (event: { tool_id: string; tool_name: string; result: string; successful: boolean; error?: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: (m.activity ?? []).map((item) => item.toolId === event.tool_id ? { ...item, result: event.result, successful: event.successful, error: event.error } : item) }
                                : m,
                        ),
                    );
                });

                channel.listen('.reasoning_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, reasoning: (m.meta?.reasoning ?? '') + event.delta } } : m,
                        ),
                    );
                });

                channel.listen('.error', (event: { message: string; recoverable: boolean }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, content: m.content, error: event.recoverable ? undefined : event.message }
                                : m,
                        ),
                    );
                    if (!event.recoverable) {
                        setIsLoading(false);
                        echo().leave(data.channel);
                        activeChannelRef.current = null;
                        streamingMessageIdRef.current = null;
                    }
                });

                channel.listen('.tool_use_failed', () => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, error: 'Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.' } : m,
                        ),
                    );
                    setIsLoading(false);
                    composerInputRef.current?.focus();
                    setTimeout(() => {
                        if (activeChannelRef.current === data.channel) {
                            echo().leave(data.channel);
                            activeChannelRef.current = null;
                            streamingMessageIdRef.current = null;
                        }
                    }, 5000);
                });
            })
            .catch(() => {
                setMessages((current) => current.filter((m) => m.id !== streamingId));
                setIsLoading(false);
                streamingMessageIdRef.current = null;
            });
    }, []);

    useEffect(() => {
        return () => {
            if (activeChannelRef.current) {
                echo().leave(activeChannelRef.current);
            }
        };
    }, []);

    const quickActionMenuItems = [
        {
            key: 'image',
            label: 'Gambar',
            icon: FileImage,
            onSelect: () => imageInputRef.current?.click(),
        },
        {
            key: 'document-file',
            label: 'File',
            icon: FileText,
            onSelect: () => fileInputRef.current?.click(),
        },
        {
            key: 'context',
            label: 'Muat context',
            icon: Sparkles,
            onSelect: () => {
                const selected = contextCards.find((item) => item.prompt === loadedContext);
                setSelectedContextId(selected?.id ?? null);
                setContextDialogOpen(true);
            },
        },
    ];

    const openEditInComposer = (id: string, content: string) => {
        setEditingMessageId(id);
        setComposerValue(content);
        requestAnimationFrame(() => {
            composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            composerInputRef.current?.focus();
            composerInputRef.current?.select();
        });
    };

    const saveEditedMessage = () => {
        const value = composerValue.trim();
        if (!editingMessageId || value.length === 0) return;

        const editedId = editingMessageId;

        setMessages((current) => {
            const idx = current.findIndex((m) => m.id === editedId);
            if (idx === -1) return current;
            return [...current.slice(0, idx), { ...current[idx], content: value }];
        });

        setEditingMessageId(null);
        setComposerValue('');

        const streamingId = `streaming-${Date.now()}`;
        streamingMessageIdRef.current = streamingId;

        setMessages((current) => [
            ...current,
            {
                id: streamingId,
                role: 'assistant',
                content: '',
                time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
            },
        ]);

        setIsLoading(true);

        fetch(chatMessage.url(), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-XSRF-TOKEN': decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? ''),
            },
            body: JSON.stringify({ message: value, model, conversation_id: conversationIdRef.current }),
        })
            .then((res) => res.json())
            .then((data: { channel: string; conversation_id: string }) => {
                activeChannelRef.current = data.channel;
                conversationIdRef.current = data.conversation_id;

                const channel = echo().private(data.channel);

                channel.listen('.stream_start', (event: { provider: string; model: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { provider: event.provider, model: event.model } } : m,
                        ),
                    );
                });

                channel.listen('.text_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, content: m.content + event.delta } : m,
                        ),
                    );
                });

                channel.listen('.stream_end', (event: { usage: { prompt_tokens: number; completion_tokens: number } }) => {
                    setMessages((current) => current
                        .filter((m) => !(m.id === streamingId && m.content === ''))
                        .map((m) => m.id === streamingId ? { ...m, meta: { ...m.meta, promptTokens: event.usage.prompt_tokens, completionTokens: event.usage.completion_tokens } } : m)
                    );
                    setIsLoading(false);
                    echo().leave(data.channel);
                    activeChannelRef.current = null;
                    streamingMessageIdRef.current = null;
                    composerInputRef.current?.focus();
                });

                channel.listen('.tool_call', (event: { tool_id: string; tool_name: string; arguments: Record<string, unknown> }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: [...(m.activity ?? []), { toolId: event.tool_id, toolName: event.tool_name, arguments: event.arguments }] }
                                : m,
                        ),
                    );
                });

                channel.listen('.tool_result', (event: { tool_id: string; tool_name: string; result: string; successful: boolean; error?: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: (m.activity ?? []).map((item) => item.toolId === event.tool_id ? { ...item, result: event.result, successful: event.successful, error: event.error } : item) }
                                : m,
                        ),
                    );
                });

                channel.listen('.reasoning_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, reasoning: (m.meta?.reasoning ?? '') + event.delta } } : m,
                        ),
                    );
                });

                channel.listen('.error', (event: { message: string; recoverable: boolean }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, error: event.recoverable ? undefined : event.message }
                                : m,
                        ),
                    );
                    if (!event.recoverable) {
                        setIsLoading(false);
                        echo().leave(data.channel);
                        activeChannelRef.current = null;
                        streamingMessageIdRef.current = null;
                        composerInputRef.current?.focus();
                    }
                });

                channel.listen('.tool_use_failed', () => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, error: 'Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.' } : m,
                        ),
                    );
                    setIsLoading(false);
                    composerInputRef.current?.focus();
                    setTimeout(() => {
                        if (activeChannelRef.current === data.channel) {
                            echo().leave(data.channel);
                            activeChannelRef.current = null;
                            streamingMessageIdRef.current = null;
                        }
                    }, 5000);
                });
            })
            .catch(() => {
                setMessages((current) => current.filter((m) => m.id !== streamingId));
                setIsLoading(false);
                streamingMessageIdRef.current = null;
                composerInputRef.current?.focus();
            });
    };

    const cancelEdit = () => {
        setEditingMessageId(null);
        setComposerValue('');
        composerInputRef.current?.focus();
    };

    const addFilesToItems = (files: FileList | null, kind: 'image' | 'file') => {
        if (!files || files.length === 0) return;
        const entries = Array.from(files).map((file, index) => ({
            id: `${kind}-${Date.now()}-${index}`,
            label: file.name,
            kind,
            file,
        }));
        setAddedItems((current) => [...current, ...entries]);
    };

    const removeAddedItem = (id: string) => {
        const removed = addedItems.find((item) => item.id === id);
        if (removed?.kind === 'context') {
            setLoadedContext('');
            setSelectedContextId(null);
        }
        setAddedItems((current) => current.filter((item) => item.id !== id));
    };

    const applyContext = () => {
        if (!selectedContextId) return;
        const selected = contextCards.find((item) => item.id === selectedContextId);
        if (!selected) return;
        setLoadedContext(selected.prompt);
        setAddedItems((current) => [
            ...current.filter((item) => item.kind !== 'context'),
            { id: `context-${selected.id}`, label: `Context: ${selected.title}`, kind: 'context' },
        ]);
        setContextDialogOpen(false);
    };

    const closeContextMenu = () => setContextMenu((current) => ({ ...current, open: false }));

    const submitComposer = () => {
        const draft = composerValue.trim();
        const hasContext = addedItems.some((item) => item.kind === 'context') && loadedContext.trim().length > 0;
        const context = hasContext ? loadedContext.trim() : '';

        if (draft.length === 0 && context.length === 0) return;

        const content =
            context.length > 0
                ? draft.length > 0
                    ? `[Context] ${context}\n\n${draft}`
                    : `[Context] ${context}`
                : draft;

        const isFirstMessage = messages.length === 0;

        const attachmentPreviews = addedItems
            .filter((item) => item.kind !== 'context' && item.file)
            .map((item) => ({
                id: item.id,
                label: item.label,
                kind: item.kind as 'image' | 'file',
                previewUrl: item.kind === 'image' && item.file ? URL.createObjectURL(item.file) : undefined,
            }));

        const newMessage: Message = {
            id: `m-${Date.now()}`,
            role: 'user',
            content,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
            ...(attachmentPreviews.length > 0 ? { attachments: attachmentPreviews } : {}),
        };

        setMessages((current) => [...current, newMessage]);
        setComposerValue('');

        setLoadedContext('');
        setSelectedContextId(null);
        setAddedItems([]);

        if (redirectAfterFirstMessage && isFirstMessage) {
            sessionStorage.setItem('pending_chat_messages', JSON.stringify([newMessage]));
            router.visit(redirectAfterFirstMessage);
            return;
        }

        const streamingId = `streaming-${Date.now()}`;
        streamingMessageIdRef.current = streamingId;

        setMessages((current) => [
            ...current,
            {
                id: streamingId,
                role: 'assistant',
                content: '',
                time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
            },
        ]);

        setIsLoading(true);

        const fileItems = addedItems.filter((item) => item.kind !== 'context' && item.file);
        let fetchInit: RequestInit;
        if (fileItems.length > 0) {
            const formData = new FormData();
            formData.append('message', content);
            if (model) formData.append('model', model);
            if (conversationIdRef.current) formData.append('conversation_id', conversationIdRef.current);
            fileItems.forEach((item) => { if (item.file) formData.append('files[]', item.file, item.label); });
            fetchInit = {
                method: 'POST',
                headers: { 'X-XSRF-TOKEN': decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '') },
                body: formData,
            };
        } else {
            fetchInit = {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? ''),
                },
                body: JSON.stringify({ message: content, model, conversation_id: conversationIdRef.current }),
            };
        }

        fetch(chatMessage.url(), fetchInit)
            .then((res) => res.json())
            .then((data: { channel: string; conversation_id: string; agent_key: string }) => {
                activeChannelRef.current = data.channel;
                conversationIdRef.current = data.conversation_id;

                setAgent({ key: data.agent_key, name: agentKeyToLabel(data.agent_key) });
                setMessages((current) =>
                    current.map((m) =>
                        m.id === streamingId ? { ...m, meta: { ...m.meta, agentKey: data.agent_key } } : m,
                    ),
                );

                const channel = echo().private(data.channel);

                channel.listen('.stream_start', (event: { provider: string; model: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, provider: event.provider, model: event.model } } : m,
                        ),
                    );
                });

                channel.listen('.text_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, content: m.content + event.delta } : m,
                        ),
                    );
                });

                channel.listen('.stream_end', (event: { usage: { prompt_tokens: number; completion_tokens: number } }) => {
                    setMessages((current) => current
                        .filter((m) => !(m.id === streamingId && m.content === ''))
                        .map((m) => m.id === streamingId ? { ...m, meta: { ...m.meta, promptTokens: event.usage.prompt_tokens, completionTokens: event.usage.completion_tokens } } : m)
                    );
                    setIsLoading(false);
                    echo().leave(data.channel);
                    activeChannelRef.current = null;
                    streamingMessageIdRef.current = null;
                    composerInputRef.current?.focus();
                });

                channel.listen('.tool_call', (event: { tool_id: string; tool_name: string; arguments: Record<string, unknown> }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: [...(m.activity ?? []), { toolId: event.tool_id, toolName: event.tool_name, arguments: event.arguments }] }
                                : m,
                        ),
                    );
                });

                channel.listen('.tool_result', (event: { tool_id: string; tool_name: string; result: string; successful: boolean; error?: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, activity: (m.activity ?? []).map((item) => item.toolId === event.tool_id ? { ...item, result: event.result, successful: event.successful, error: event.error } : item) }
                                : m,
                        ),
                    );
                });

                channel.listen('.reasoning_delta', (event: { delta: string }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, meta: { ...m.meta, reasoning: (m.meta?.reasoning ?? '') + event.delta } } : m,
                        ),
                    );
                });

                channel.listen('.error', (event: { message: string; recoverable: boolean }) => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId
                                ? { ...m, content: m.content, error: event.recoverable ? undefined : event.message }
                                : m,
                        ),
                    );
                    if (!event.recoverable) {
                        setIsLoading(false);
                        echo().leave(data.channel);
                        activeChannelRef.current = null;
                        streamingMessageIdRef.current = null;
                        composerInputRef.current?.focus();
                    }
                });

                channel.listen('.tool_use_failed', () => {
                    setMessages((current) =>
                        current.map((m) =>
                            m.id === streamingId ? { ...m, error: 'Terjadi kesalahan saat memproses permintaan. Silakan coba lagi.' } : m,
                        ),
                    );
                    setIsLoading(false);
                    composerInputRef.current?.focus();
                    setTimeout(() => {
                        if (activeChannelRef.current === data.channel) {
                            echo().leave(data.channel);
                            activeChannelRef.current = null;
                            streamingMessageIdRef.current = null;
                        }
                    }, 5000);
                });
            })
            .catch(() => {
                setMessages((current) => current.filter((m) => m.id !== streamingId));
                setIsLoading(false);
                streamingMessageIdRef.current = null;
                composerInputRef.current?.focus();
            });
    };

    const contextMenuItems = [
        {
            key: 'edit',
            label: 'Edit pesan',
            icon: PencilLine,
            onClick: () => {
                if (!contextMenu.messageId) { closeContextMenu(); return; }
                openEditInComposer(contextMenu.messageId, contextMenu.content);
                closeContextMenu();
            },
        },
        { key: 'cancel', label: 'Batal', icon: X, onClick: closeContextMenu },
    ];

    const shouldUsePlaneButton = !editingMessageId && (composerValue.trim().length > 0 || loadedContext.trim().length > 0);

    return (
        <div className="mx-auto flex h-full min-h-0 w-full max-w-5xl flex-1 flex-col overflow-hidden px-0 pb-4" onClick={closeContextMenu}>
            <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => { addFilesToItems(event.target.files, 'image'); event.target.value = ''; }}
            />
            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(event) => { addFilesToItems(event.target.files, 'file'); event.target.value = ''; }}
            />

            <Card className="bg-background min-h-0 flex-1 overflow-hidden border-0 px-0 py-0 shadow-none">
                <CardContent className="flex h-full min-h-0 flex-1 flex-col overflow-hidden p-0">
                    <div ref={chatContainerRef} className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
                        {messages.length === 0 && (
                            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                                <p className="text-foreground text-base font-medium">Apa yang ingin kamu tanyakan?</p>
                                <p className="text-muted-foreground text-sm">Mulai percakapan dengan mengetik pesan di bawah.</p>
                            </div>
                        )}
                        {messages.map((message) => (
                            <div
                                key={message.id}
                                className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div
                                        onContextMenu={(event) => {
                                            if (message.role !== 'user') return;
                                            event.preventDefault();
                                            setContextMenu({
                                                open: true,
                                                x: event.clientX,
                                                y: event.clientY,
                                                messageId: message.id,
                                                content: message.content,
                                            });
                                        }}
                                        style={chatBubbleMaxWidth > 0 ? { maxWidth: `${chatBubbleMaxWidth}px` } : undefined}
                                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                                            message.role === 'user'
                                                ? `bg-primary text-primary-foreground rounded-tr-sm cursor-context-menu ${editingMessageId === message.id ? 'ring-primary/40 ring-2' : ''}`
                                                : message.error
                                                ? 'bg-red-500/10 text-foreground rounded-tl-sm border border-red-500/20'
                                                : `${agentBubbleClass(message.meta?.agentKey)} rounded-tl-sm ${editingMessageId ? 'opacity-45 blur-[1.5px]' : ''}`
                                        }`}
                                    >
                                        {message.role === 'user' && message.attachments && message.attachments.length > 0 && (
                                            <div className="mb-2 flex flex-wrap gap-2">
                                                {message.attachments.map((att) =>
                                                    att.kind === 'image' && att.previewUrl ? (
                                                        <div
                                                            key={att.id}
                                                            className="group relative cursor-pointer"
                                                            onClick={() => setPreviewImage({ src: att.previewUrl!, label: att.label })}
                                                        >
                                                            <img
                                                                src={att.previewUrl}
                                                                alt={att.label}
                                                                className="max-h-40 max-w-full rounded-lg object-cover"
                                                            />
                                                            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                                                                <Eye className="size-6 text-white drop-shadow" />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <a
                                                            key={att.id}
                                                            href={att.previewUrl}
                                                            download={att.label}
                                                            className="group flex items-center gap-1.5 rounded-lg bg-primary-foreground/10 px-2.5 py-1.5 transition-colors hover:bg-primary-foreground/20"
                                                            onClick={(e) => { if (!att.previewUrl) e.preventDefault(); }}
                                                        >
                                                            <span className="relative size-3.5 shrink-0">
                                                                <FileText className="absolute inset-0 size-3.5 opacity-70 transition-opacity group-hover:opacity-0" />
                                                                <Download className="absolute inset-0 size-3.5 opacity-0 transition-opacity group-hover:opacity-70" />
                                                            </span>
                                                            <span className="max-w-[160px] truncate text-[11px] opacity-90">{att.label}</span>
                                                        </a>
                                                    ),
                                                )}
                                            </div>
                                        )}
                                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{stripToolCalls(message.content)}</p>
                                        {message.role === 'assistant' && message.error && (
                                            <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2">
                                                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-500" />
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[12px] font-medium text-red-600 dark:text-red-400">Gagal memproses</p>
                                                    <p className="mt-0.5 break-words text-[11px] text-red-500/80">{message.error}</p>
                                                </div>
                                            </div>
                                        )}
                                        {message.role === 'assistant' && message.meta?.reasoning && (
                                            <details className="mt-2 border-t border-muted-foreground/10 pt-2">
                                                <summary className="flex cursor-pointer select-none list-none items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
                                                    <Brain className="size-3" />
                                                    <span>Reasoning</span>
                                                </summary>
                                                <p className="mt-1 whitespace-pre-wrap text-[11px] leading-relaxed text-muted-foreground">{message.meta.reasoning}</p>
                                            </details>
                                        )}
                                        {message.role === 'assistant' && message.activity && message.activity.length > 0 && (
                                            <div className="mt-2 border-t border-muted-foreground/10 pt-2">
                                                <div className={`mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider ${agentColor(message.meta?.agentKey).header}`}>
                                                    <User className="size-2.5" />
                                                    {message.meta?.agentKey ? agentKeyToLabel(message.meta.agentKey) : 'Pipeline'}
                                                </div>
                                                {message.activity.map((item, index) => (
                                                    <PipelineStep key={item.toolId} item={item} index={index} parentAgentKey={message.meta?.agentKey} />
                                                ))}
                                            </div>
                                        )}
                                        <div className={`mt-2 flex items-center gap-2 text-[10px] ${message.role === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                            <span>{message.time}</span>
                                            {message.role === 'assistant' && message.meta?.agentKey && (
                                                <span className="font-medium text-foreground/70">{agentKeyToLabel(message.meta.agentKey)}</span>
                                            )}
                                            {message.role === 'assistant' && message.meta?.model && (
                                                <span className="opacity-60">{message.meta.provider} · {message.meta.model.split('-').slice(0, 3).join('-')}</span>
                                            )}
                                            {message.role === 'assistant' && message.meta?.completionTokens !== undefined && (
                                                <span className="opacity-60">{message.meta.promptTokens}↑ {message.meta.completionTokens}↓</span>
                                            )}
                                        </div>
                                    </div>
                                    {message.role === 'user' && editingMessageId === message.id && (
                                        <Button type="button" variant="secondary" size="sm" className="mt-1 h-7 px-2 text-xs" onClick={cancelEdit}>
                                            <X className="size-3" />
                                            Batal
                                        </Button>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex items-start gap-3 justify-start">
                                <div className="bg-muted text-foreground rounded-2xl rounded-tl-sm px-4 py-3 text-sm">
                                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {addedItems.length > 0 && (
                        <div className="shrink-0 px-4 pb-2">
                            <div className="flex flex-wrap items-center gap-2">
                                {addedItems.map((item) => (
                                    <Badge key={item.id} variant="secondary" className="flex max-w-full items-center gap-1 pr-1">
                                        <span className="truncate">{item.label}</span>
                                        <Button type="button" variant="ghost" size="icon" className="size-5 rounded-sm" onClick={() => removeAddedItem(item.id)}>
                                            <X className="size-3" />
                                        </Button>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    <div ref={composerRef} className="bg-background shrink-0 px-4 pb-2 pt-1">
                        <Card className="bg-background flex min-h-14 items-center gap-1 rounded-xl py-0 shadow-sm transition-shadow focus-within:shadow-md">
                            <CardContent className="flex w-full items-center gap-1 p-2">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-muted-foreground size-9 rounded-md">
                                            <Plus className="size-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent side="top" align="start" className="w-52">
                                        {quickActionMenuItems.map((item) => (
                                            <DropdownMenuItem key={item.key} onSelect={item.onSelect}>
                                                <item.icon className="mr-2 size-4" />
                                                {item.label}
                                            </DropdownMenuItem>
                                        ))}
                                        {editingMessageId && (
                                            <>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem onSelect={cancelEdit}>
                                                    <X className="mr-2 size-4" />
                                                    Batalkan edit
                                                </DropdownMenuItem>
                                            </>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <Input
                                    ref={composerInputRef}
                                    value={composerValue}
                                    onChange={(event) => setComposerValue(event.target.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' && !event.shiftKey) {
                                            event.preventDefault();
                                            if (editingMessageId) { saveEditedMessage(); } else { submitComposer(); }
                                        }
                                    }}
                                    className="h-10 min-w-0 flex-1 border-0 bg-transparent text-sm shadow-none focus-visible:ring-0"
                                    placeholder={editingMessageId ? 'Edit pesan user...' : 'Tanyakan apa saja'}                                    disabled={isLoading}                                />
                                <Button variant="ghost" size="icon" className="text-muted-foreground size-9 rounded-md">
                                    <Mic className="size-4" />
                                </Button>
                                <Button
                                    size={editingMessageId ? 'default' : 'icon'}
                                    variant={isLoading ? 'secondary' : 'default'}
                                    className={editingMessageId ? 'h-10 rounded-lg px-4' : 'size-10 rounded-lg'}
                                    onClick={() => {
                                        if (isLoading) {
                                            if (activeChannelRef.current) {
                                                echo().leave(activeChannelRef.current);
                                                activeChannelRef.current = null;
                                            }
                                            if (streamingMessageIdRef.current) {
                                                setMessages((current) => current.filter((m) => m.id !== streamingMessageIdRef.current || m.content !== ''));
                                            }
                                            streamingMessageIdRef.current = null;
                                            setIsLoading(false);
                                            composerInputRef.current?.focus();
                                            return;
                                        }
                                        if (editingMessageId) { saveEditedMessage(); return; }
                                        submitComposer();
                                    }}
                                >
                                    {isLoading ? <Square className="size-4 fill-current" /> : editingMessageId ? 'Simpan' : shouldUsePlaneButton ? <SendHorizontal className="size-4" /> : <AudioLines className="size-4" />}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

            {previewImage && (
                <Dialog open onOpenChange={() => setPreviewImage(null)}>
                    <DialogContent className="flex min-h-svh min-w-svw items-center justify-center border-0 bg-black/90 p-4 shadow-none">
                        <button
                            type="button"
                            className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-1.5 text-white transition-colors hover:bg-white/20"
                            onClick={() => setPreviewImage(null)}
                        >
                            <X className="size-5" />
                        </button>
                        <img
                            src={previewImage.src}
                            alt={previewImage.label}
                            className="max-h-full max-w-full rounded-lg object-contain"
                        />
                    </DialogContent>
                </Dialog>
            )}

            {contextMenu.open && (
                <div
                    className="fixed z-50"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onClick={(event) => event.stopPropagation()}
                >
                    <Card className="py-0 shadow-md">
                        <CardContent className="p-1">
                            {contextMenuItems.map((item) => (
                                <Button key={item.key} type="button" variant="ghost" size="sm" className="w-full justify-start rounded-sm px-2 text-sm" onClick={item.onClick}>
                                    <item.icon className="mr-2 size-4" />
                                    {item.label}
                                </Button>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            )}

            <Dialog open={contextDialogOpen} onOpenChange={setContextDialogOpen}>
                <DialogContent className="min-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Muat context</DialogTitle>
                        <DialogDescription>Tambahkan context untuk membantu agent memahami kebutuhanmu.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3 sm:grid-cols-3">
                        {contextCards.map((item) => (
                            <Card
                                key={item.id}
                                className={`cursor-pointer overflow-hidden border pt-0 transition ${selectedContextId === item.id ? 'border-primary ring-primary/30 ring-2' : 'hover:border-primary/40'}`}
                                onClick={() => setSelectedContextId(item.id)}
                            >
                                <img src={item.image} alt={item.title} className="h-28 w-full object-cover" />
                                <CardContent className="space-y-1 p-3">
                                    <p className="text-sm font-semibold">{item.title}</p>
                                    <p className="text-muted-foreground text-xs">{item.description}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setContextDialogOpen(false)}>Batal</Button>
                        <Button onClick={applyContext}>Muat</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
