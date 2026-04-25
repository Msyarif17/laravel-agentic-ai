import { useSyncExternalStore } from 'react';
import { index as aiModelsIndex, selected as aiModelSelected, select as aiModelSelect } from '@/actions/App/Http/Controllers/AiModelController';

export type AiModel = {
    value: string;
    label: string;
    provider: string;
};

const AI_MODEL_DEFAULT = 'openai:gpt-4o';

const listeners = new Set<() => void>();

let currentModel: string = AI_MODEL_DEFAULT;
let models: AiModel[] = [];
let fetchedModels = false;

const notify = (): void => listeners.forEach((l) => l());

const subscribe = (callback: () => void) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
};

const getSnapshot = () => currentModel;
const getModelsSnapshot = () => models;

const getServerSnapshot = () => AI_MODEL_DEFAULT;
const EMPTY_MODELS: AiModel[] = [];
const getModelsServerSnapshot = (): AiModel[] => EMPTY_MODELS;

function init(): void {
    if (typeof window === 'undefined') return;

    if (!fetchedModels) {
        fetchedModels = true;

        Promise.all([
            fetch(aiModelsIndex.url()).then((r) => r.json()),
            fetch(aiModelSelected.url()).then((r) => r.json()),
        ])
            .then(([data, selectedData]: [AiModel[], { value: string }]) => {
                models = data;
                const stored = selectedData.value ?? AI_MODEL_DEFAULT;
                const valid = data.some((m) => m.value === stored);
                currentModel = valid ? stored : (data[0]?.value ?? AI_MODEL_DEFAULT);
                notify();
            })
            .catch(() => {});
    }
}

export function setAiModel(value: string): void {
    currentModel = value;
    notify();

    fetch(aiModelSelect.url(), {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': decodeURIComponent(
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
            ),
        },
        body: JSON.stringify({ value }),
    }).catch(() => {});
}

export function useAiModel() {
    init();

    const model = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    const availableModels = useSyncExternalStore(subscribe, getModelsSnapshot, getModelsServerSnapshot);

    return { model, availableModels, setModel: setAiModel };
}
