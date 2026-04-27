import { useEffect, useState } from 'react';

const STORAGE_KEY = 'active_agent';

type ActiveAgent = { key: string; name: string };

export function useActiveAgent() {
    const [agent, setAgentState] = useState<ActiveAgent | null>(() => {
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            return raw ? (JSON.parse(raw) as ActiveAgent) : null;
        } catch {
            return null;
        }
    });

    useEffect(() => {
        const handler = () => {
            try {
                const raw = sessionStorage.getItem(STORAGE_KEY);
                setAgentState(raw ? (JSON.parse(raw) as ActiveAgent) : null);
            } catch {
                setAgentState(null);
            }
        };
        window.addEventListener('active-agent-changed', handler);
        return () => window.removeEventListener('active-agent-changed', handler);
    }, []);

    const setAgent = (value: ActiveAgent | null) => {
        if (value) {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
        } else {
            sessionStorage.removeItem(STORAGE_KEY);
        }
        window.dispatchEvent(new Event('active-agent-changed'));
    };

    return { agent, setAgent };
}
