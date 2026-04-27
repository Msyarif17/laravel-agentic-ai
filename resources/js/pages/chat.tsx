import { Head } from '@inertiajs/react';
import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import ChatView, { type Message } from '@/components/chat-view';
import { chat } from '@/routes';

function loadPendingMessages(): { messages: Message[]; prompt: string | null } {
    const raw = sessionStorage.getItem('pending_chat_messages');
    if (!raw) return { messages: [], prompt: null };
    sessionStorage.removeItem('pending_chat_messages');
    try {
        const messages: Message[] = JSON.parse(raw);
        const lastUser = [...messages].reverse().find((m) => m.role === 'user');
        return { messages, prompt: lastUser?.content ?? null };
    } catch {
        return { messages: [], prompt: null };
    }
}

interface ChatPageProps extends Record<string, unknown> {
    conversationId?: string;
    initialMessages?: Message[];
    resumeMessage?: string;
}

export default function Chat() {
    const { conversationId, initialMessages: serverMessages, resumeMessage } = usePage<ChatPageProps>().props;

    const [{ messages: pendingMessages, prompt: autoSubmitMessage }] = useState(() =>
        serverMessages ? { messages: [], prompt: null } : loadPendingMessages(),
    );

    const initialMessages = serverMessages ?? pendingMessages;

    return (
        <>
            <Head title="Agentic AI Chat" />
            <ChatView
                key={conversationId ?? 'new'}
                initialMessages={initialMessages}
                autoSubmitMessage={autoSubmitMessage ?? undefined}
                resumeMessage={resumeMessage}
                conversationId={conversationId}
            />
        </>
    );
}

Chat.layout = {
    breadcrumbs: [
        {
            title: 'Agentic AI Chat',
            href: chat(),
        },
    ],
};
