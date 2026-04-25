import { Head } from '@inertiajs/react';
import ChatView from '@/components/chat-view';
import { chat, newMethod } from '@/routes';

export default function New() {
    return (
        <>
            <Head title="Chat Baru" />
            <ChatView redirectAfterFirstMessage={chat.url()} />
        </>
    );
}

New.layout = {
    breadcrumbs: [
        {
            title: 'Chat Baru',
            href: newMethod(),
        },
    ],
};
