import { router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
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
import { AudioLines, FileImage, FileText, Mic, PencilLine, Plus, SendHorizontal, Sparkles, X } from 'lucide-react';

export type Message = {
    id: string;
    role: string;
    content: string;
    time: string;
};

interface ChatViewProps {
    initialMessages?: Message[];
    redirectAfterFirstMessage?: string;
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

export default function ChatView({ initialMessages = [], redirectAfterFirstMessage }: ChatViewProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [composerValue, setComposerValue] = useState('');
    const [addedItems, setAddedItems] = useState<Array<{ id: string; label: string; kind: 'image' | 'file' | 'context' }>>([]);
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
    const [chatBubbleMaxWidth, setChatBubbleMaxWidth] = useState(0);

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
        setMessages((current) =>
            current.map((message) =>
                message.id === editingMessageId ? { ...message, content: value } : message,
            ),
        );
        setEditingMessageId(null);
        setComposerValue('');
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

        const newMessage: Message = {
            id: `m-${Date.now()}`,
            role: 'user',
            content,
            time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }),
        };

        setMessages((current) => [...current, newMessage]);
        setComposerValue('');

        if (hasContext) {
            setLoadedContext('');
            setSelectedContextId(null);
            setAddedItems((current) => current.filter((item) => item.kind !== 'context'));
        }

        if (redirectAfterFirstMessage && isFirstMessage) {
            sessionStorage.setItem('pending_chat_messages', JSON.stringify([newMessage]));
            router.visit(redirectAfterFirstMessage);
            return;
        }

        composerInputRef.current?.focus();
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
                                                : `bg-muted text-foreground rounded-tl-sm ${editingMessageId ? 'opacity-45 blur-[1.5px]' : ''}`
                                        }`}
                                    >
                                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.content}</p>
                                        <p className={`mt-2 text-[10px] ${message.role === 'user' ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                                            {message.time}
                                        </p>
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
                                    placeholder={editingMessageId ? 'Edit pesan user...' : 'Tanyakan apa saja'}
                                />
                                <Button variant="ghost" size="icon" className="text-muted-foreground size-9 rounded-md">
                                    <Mic className="size-4" />
                                </Button>
                                <Button
                                    size={editingMessageId ? 'default' : 'icon'}
                                    className={editingMessageId ? 'h-10 rounded-lg px-4' : 'size-10 rounded-lg'}
                                    onClick={() => { if (editingMessageId) { saveEditedMessage(); return; } submitComposer(); }}
                                >
                                    {editingMessageId ? 'Simpan' : shouldUsePlaneButton ? <SendHorizontal className="size-4" /> : <AudioLines className="size-4" />}
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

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
