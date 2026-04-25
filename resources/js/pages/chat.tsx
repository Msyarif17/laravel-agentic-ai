import { Head } from '@inertiajs/react';
import { useState } from 'react';
import ChatView, { type Message } from '@/components/chat-view';
import { chat } from '@/routes';

function loadPendingMessages(): Message[] {
    const raw = sessionStorage.getItem('pending_chat_messages');
    if (!raw) return [];
    sessionStorage.removeItem('pending_chat_messages');
    try { return JSON.parse(raw); } catch { return []; }
}

export default function Chat() {
    const [initialMessages] = useState<Message[]>(loadPendingMessages);

    return (
        <>
            <Head title="Agentic AI Chat" />
            <ChatView initialMessages={initialMessages} />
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
