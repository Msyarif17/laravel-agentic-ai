import { Head, Link, router } from '@inertiajs/react';
import { usePage } from '@inertiajs/react';
import { Bot, Brain, Code2, MessageSquarePlus, ShieldCheck, Sparkles, TrendingUp, Wrench, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { agents as agentsRoute } from '@/routes';
import { newMethod } from '@/routes';
import { useActiveAgent } from '@/hooks/use-active-agent';

type Agent = {
    key: string;
    name: string;
    description: string;
};

interface AgentPageProps extends Record<string, unknown> {
    agents: Agent[];
}

const agentVisual: Record<string, {
    icon: React.ElementType;
    gradient: string;
    badge: string;
    badgeText: string;
    ring: string;
}> = {
    programmer:        { icon: Code2,          gradient: 'from-blue-500/10 to-blue-600/5',    badge: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',    badgeText: 'Engineering',   ring: 'ring-blue-500/20' },
    tech_support:      { icon: Wrench,         gradient: 'from-cyan-500/10 to-cyan-600/5',    badge: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',    badgeText: 'Support',       ring: 'ring-cyan-500/20' },
    creative_director: { icon: Sparkles,       gradient: 'from-purple-500/10 to-purple-600/5',badge: 'bg-purple-500/10 text-purple-600 dark:text-purple-400', badgeText: 'Creative',  ring: 'ring-purple-500/20' },
    sales_coach:       { icon: TrendingUp,     gradient: 'from-green-500/10 to-green-600/5',  badge: 'bg-green-500/10 text-green-600 dark:text-green-400',  badgeText: 'Sales',         ring: 'ring-green-500/20' },
    q_a_inspector:     { icon: ShieldCheck,    gradient: 'from-rose-500/10 to-rose-600/5',    badge: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',    badgeText: 'Quality',       ring: 'ring-rose-500/20' },
    polymath:          { icon: Brain,          gradient: 'from-amber-500/10 to-amber-600/5',  badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',  badgeText: 'Knowledge',     ring: 'ring-amber-500/20' },
};

function fallbackVisual(key: string): (typeof agentVisual)[string] {
    const hues = [
        { icon: Bot,  gradient: 'from-slate-500/10 to-slate-600/5', badge: 'bg-slate-500/10 text-slate-600 dark:text-slate-400', badgeText: 'Agent', ring: 'ring-slate-500/20' },
        { icon: Zap,  gradient: 'from-indigo-500/10 to-indigo-600/5', badge: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400', badgeText: 'Agent', ring: 'ring-indigo-500/20' },
    ];
    const idx = key.charCodeAt(0) % hues.length;
    return hues[idx];
}

export default function AgentPage() {
    const { agents } = usePage<AgentPageProps>().props;
    const { setAgent } = useActiveAgent();

    return (
        <>
            <Head title="Karyawan AI" />

            <div className="flex flex-col gap-6 p-6">
                <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-xl font-semibold text-foreground">Karyawan AI</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Agent yang tersedia akan dipilih otomatis berdasarkan konteks percakapanmu.
                        </p>
                    </div>
                    <Button asChild size="sm">
                        <Link href={newMethod().url}>
                            <MessageSquarePlus className="mr-2 size-4" />
                            Chat Baru
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {agents.map((agent) => {
                        const visual = agentVisual[agent.key] ?? fallbackVisual(agent.key);
                        const Icon = visual.icon;

                        return (
                            <Card
                                key={agent.key}
                                className={`relative overflow-hidden ring-1 ${visual.ring} border-transparent pt-0 transition-shadow hover:shadow-md`}
                            >
                                <div className={`absolute inset-0 bg-gradient-to-br ${visual.gradient} pointer-events-none`} />

                                <CardHeader className="relative px-5 pt-5 pb-3">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className={`flex size-10 items-center justify-center rounded-xl ${visual.badge.split(' ').slice(0, 1).join(' ')}`}>
                                            <Icon className={`size-5 ${visual.badge.split(' ').slice(1).join(' ')}`} />
                                        </div>
                                        <Badge variant="secondary" className={`shrink-0 text-[11px] ${visual.badge}`}>
                                            {visual.badgeText}
                                        </Badge>
                                    </div>
                                    <div className="mt-3">
                                        <h2 className="text-sm font-semibold text-foreground">{agent.name}</h2>
                                    </div>
                                </CardHeader>

                                <CardContent className="relative px-5 pb-4">
                                    <p className="text-[13px] leading-relaxed text-muted-foreground line-clamp-3">
                                        {agent.description}
                                    </p>
                                </CardContent>

                                <CardFooter className="relative px-5 pb-5">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="w-full"
                                        onClick={() => {
                                            setAgent({ key: agent.key, name: agent.name });
                                            router.visit(newMethod().url);
                                        }}
                                    >
                                        <MessageSquarePlus className="mr-2 size-3.5" />
                                        Mulai Chat
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

AgentPage.layout = {
    breadcrumbs: [
        {
            title: 'Karyawan AI',
            href: agentsRoute(),
        },
    ],
};
