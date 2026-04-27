import { Link, router, usePage } from '@inertiajs/react';
import { Bot, FolderOpen, MessageSquarePlus, Settings, Trash2, TrendingUp } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Button } from '@/components/ui/button';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { destroy as chatDestroy, destroyAll as chatDestroyAll } from '@/actions/App/Http/Controllers/ChatController';
import { show as chatShow } from '@/routes/chat';
import { agents as agentsRoute, newMethod } from '@/routes';
import { edit as profileEdit } from '@/routes/profile';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Chat Baru',
        href: newMethod(),
        icon: MessageSquarePlus,
    },
    {
        title: 'Karyawan AI',
        href: agentsRoute().url,
        icon: Bot,
    },
    {
        title: 'Insights',
        href: '#',
        icon: TrendingUp,
    },
    {
        title: 'Berkas',
        href: '#',
        icon: FolderOpen,
    },
    {
        title: 'Settings',
        href: profileEdit().url,
        icon: Settings,
    },
];

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { chatHistory } = usePage<{ chatHistory: { id: string; title: string }[] }>().props;
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
                <SidebarGroup className="px-2 py-0">
                    <SidebarGroupLabel className="group/label flex items-center justify-between">
                        <span>Riwayat Chat</span>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="invisible group-hover/label:visible size-5 text-muted-foreground hover:text-destructive"
                            onClick={() => router.delete(chatDestroyAll.url())}
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {chatHistory.map((item) => (
                            <SidebarMenuItem key={item.id} className="group/item relative">
                                <SidebarMenuButton asChild tooltip={{ children: item.title }}>
                                    <Link href={chatShow.url(item.id)}>
                                        <span className="truncate flex-1">{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="invisible group-hover/item:visible absolute right-2 top-1/2 -translate-y-1/2 size-6 text-muted-foreground hover:text-destructive"
                                    onClick={(e) => { e.preventDefault(); router.delete(chatDestroy.url(item.id)); }}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </SidebarMenuItem>
                        ))}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
