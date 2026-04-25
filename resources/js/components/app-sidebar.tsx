import { Link } from '@inertiajs/react';
import { Bot, FolderOpen, MessageSquarePlus, Settings, TrendingUp } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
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
import { chat, newMethod } from '@/routes';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Chat Baru',
        href: newMethod(),
        icon: MessageSquarePlus,
    },
    {
        title: 'Karyawan AI',
        href: '#',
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
        href: '#',
        icon: Settings,
    },
];

const footerNavItems: NavItem[] = [
    
];

const chatHistoryItems = [
    { id: 1, title: 'Prioritas eksekusi 14 hari', href: '#' },
    { id: 2, title: 'Audit onboarding funnel', href: '#' },
    { id: 3, title: 'Strategi retention Q3', href: '#' },
];

export function AppSidebar() {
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
                    <SidebarGroupLabel>Riwayat Chat</SidebarGroupLabel>
                    <SidebarMenu>
                        {chatHistoryItems.map((item) => (
                            <SidebarMenuItem key={item.id}>
                                <SidebarMenuButton asChild tooltip={{ children: item.title }}>
                                    <Link href={item.href}>
                                        <span className="truncate">{item.title}</span>
                                    </Link>
                                </SidebarMenuButton>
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
