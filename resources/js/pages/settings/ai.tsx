import { Form, Head, useForm } from '@inertiajs/react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Link2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import AiController from '@/actions/App/Http/Controllers/Settings/AiController';
import Heading from '@/components/heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { edit } from '@/routes/settings/ai';

type Provider = {
    key: string;
    label: string;
    placeholder: string;
    setting: string;
    type: 'key' | 'url';
};

type Props = {
    providers: Provider[];
    configured: Record<string, boolean>;
};

function ProviderRow({
    provider,
    isConfigured,
}: {
    provider: Provider;
    isConfigured: boolean;
}) {
    const [visible, setVisible] = useState(false);
    const { delete: destroy, processing: destroying } = useForm({ key: provider.key });

    return (
        <div className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    {provider.type === 'url' ? (
                        <Link2 className="size-4 text-muted-foreground" />
                    ) : (
                        <KeyRound className="size-4 text-muted-foreground" />
                    )}
                    <span className="text-sm font-medium">{provider.label}</span>
                </div>
                {isConfigured && (
                    <Badge variant="secondary" className="gap-1 bg-green-500/10 text-green-600 dark:text-green-400">
                        <CheckCircle2 className="size-3" />
                        Configured
                    </Badge>
                )}
            </div>

            <div className="flex items-center gap-2">
                <div className="relative flex-1">
                    <Input
                        type={visible ? 'text' : 'password'}
                        name={provider.key}
                        placeholder={isConfigured ? '••••••••••••••••' : provider.placeholder}
                        className="pr-10"
                        autoComplete="off"
                    />
                    <button
                        type="button"
                        onClick={() => setVisible((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        tabIndex={-1}
                    >
                        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                </div>

                {isConfigured && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 text-destructive hover:text-destructive"
                        disabled={destroying}
                        onClick={() =>
                            destroy(AiController.destroy.url(), {
                                data: { key: provider.key },
                                preserveScroll: true,
                            })
                        }
                    >
                        <Trash2 className="size-4" />
                    </Button>
                )}
            </div>
        </div>
    );
}

export default function AiSettings({ providers, configured }: Props) {
    return (
        <>
            <Head title="AI Configuration" />
            <h1 className="sr-only">AI Configuration</h1>

            <div className="space-y-6">
                <Heading
                    variant="small"
                    title="AI Provider Keys"
                    description="Configure API keys for AI providers. Keys are encrypted and stored securely."
                />

                <Form
                    {...AiController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-4"
                >
                    {({ processing }) => (
                        <>
                            {providers.map((provider, index) => (
                                <div key={provider.key}>
                                    <ProviderRow
                                        provider={provider}
                                        isConfigured={configured[provider.key] ?? false}
                                    />
                                    {index < providers.length - 1 && <Separator className="mt-4" />}
                                </div>
                            ))}

                            <div className="flex justify-end pt-2">
                                <Button type="submit" disabled={processing}>
                                    Save Keys
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>
        </>
    );
}

AiSettings.layout = {
    breadcrumbs: [
        {
            title: 'AI Configuration',
            href: edit(),
        },
    ],
};
