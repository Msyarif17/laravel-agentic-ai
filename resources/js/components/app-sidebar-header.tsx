import { Breadcrumbs } from '@/components/breadcrumbs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useActiveAgent } from '@/hooks/use-active-agent';
import { useAiModel } from '@/hooks/use-ai-model';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';
import { X } from 'lucide-react';

const agentBadgeColors: Record<string, string> = {
    programmer:        'bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20',
    tech_support:      'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 ring-cyan-500/20',
    creative_director: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-purple-500/20',
    sales_coach:       'bg-green-500/10 text-green-600 dark:text-green-400 ring-green-500/20',
    q_a_inspector:     'bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-rose-500/20',
    polymath:          'bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20',
};

function agentBadgeClass(key: string): string {
    return agentBadgeColors[key] ?? 'bg-slate-500/10 text-slate-600 dark:text-slate-400 ring-slate-500/20';
}

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { model, availableModels, setModel } = useAiModel();
    const { agent, setAgent } = useActiveAgent();

    return (
        <header className="flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border/50 px-6 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
            <div className="flex items-center gap-2">
                <SidebarTrigger className="-ml-1" />
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>
            {agent && (
                <div className={`ml-3 flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${agentBadgeClass(agent.key)}`}>
                    <span>{agent.name}</span>
                    <button
                        onClick={() => setAgent(null)}
                        className="ml-0.5 rounded-full opacity-60 hover:opacity-100 focus:outline-none"
                    >
                        <X className="size-3" />
                    </button>
                </div>
            )}
            <div className="ml-auto">
                <Select value={model} onValueChange={setModel}>
                    <SelectTrigger className="h-8 w-auto gap-2 border-none bg-transparent text-sm shadow-none focus:ring-0">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                        {availableModels.map((m) => (
                            <SelectItem key={m.value} value={m.value}>
                                {m.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        </header>
    );
}
