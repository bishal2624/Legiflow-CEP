'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  FileText,
  Home,
  Gavel,
  Book,
  FileUp,
  Settings,
  BarChart,
  FileQuestion,
  MessageSquare,
  ShieldAlert,
  FileCheck,
  LogOut,
  Clock,
  LoaderCircle,
  Menu,
} from 'lucide-react';
import { ThemeProvider, useTheme } from '@/hooks/use-theme';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { SmartAssistant } from '@/components/legiflow/smart-assistant';

const navItems = [
  { href: '/dashboard', icon: Home, label: 'Home' },
  { href: '/analyze', icon: FileUp, label: 'Upload Documents' },
  { href: '/samples', icon: FileCheck, label: 'Sample Agreements' },
  { href: '/agreements', icon: FileText, label: 'Agreements' },
  { href: '/risk', icon: ShieldAlert, label: 'High-Risk Agreements' },
  { href: '/reference', icon: Book, label: 'Legal Reference' },
  { href: '/search', icon: FileQuestion, label: 'Clause Search' },
  { href: '/compare', icon: BarChart, label: 'Compare' },
  { href: '/history', icon: Clock, label: 'History' },
  { href: '/notifications', icon: Gavel, label: 'Notifications' },
  { href: '/help', icon: MessageSquare, label: 'Help' },
  { href: '/settings', icon: Settings, label: 'Settings' },
];

function SidebarContent({
  pathname,
  userLabel,
  onNavigate,
}: {
  pathname: string;
  userLabel: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex flex-col h-full">
      <h3 className="text-base font-semibold text-foreground/80 px-3 mb-4">
        Navigation
      </h3>
      <nav className="flex-grow space-y-1 overflow-y-auto pr-1">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
              pathname === item.href
                ? 'bg-gradient-to-r from-sky-500/10 to-purple-500/10 text-accent-foreground'
                : 'text-muted-foreground hover:bg-card hover:text-foreground'
            }`}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="mt-4 pt-3 border-t border-border/40 px-3 pb-2 text-xs text-muted-foreground">
        <p>Signed in as:</p>
        <div className="px-2 py-1 mt-2 rounded-full bg-card font-semibold text-center truncate">
          {userLabel}
        </div>
      </div>
    </div>
  );
}

function AppHeader({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="fixed left-0 right-0 top-0 h-16 flex items-center justify-between px-4 sm:px-5 z-30 backdrop-blur-md bg-background/30 border-b border-border/30">
      <div className="flex items-center gap-3">
        {user && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white shadow-lg">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-90"
            >
              <path d="M4 22h16" />
              <path d="M4 22V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14" />
              <path d="M12 6V4" />
              <path d="M12 14h-2" />
              <path d="M12 18h-4" />
            </svg>
          </div>
          <div>
            <h1 className="font-bold text-lg">LegiFlow</h1>
          </div>
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          onClick={toggleTheme}
          size="sm"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? '🌙' : '☀️'}
        </Button>
        {user ? (
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden sm:inline-block text-sm font-medium px-3 py-1.5 rounded-full bg-card/80 max-w-[200px] truncate">
              {user.displayName || user.email}
            </span>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut className="sm:mr-2 h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </Button>
          </div>
        ) : (
          <Link href="/login">
            <Button>Sign In</Button>
          </Link>
        )}
      </div>
    </header>
  );
}

function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-foreground">
        <LoaderCircle className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) {
    if (pathname === '/login') {
      return <>{children}</>;
    }
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-foreground">
        <LoaderCircle className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const userLabel = user.displayName || user.email || 'User';

  return (
    <div className="min-h-screen flex text-foreground relative">
      <AppHeader onOpenMobileMenu={() => setMobileMenuOpen(true)} />

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetTrigger asChild>
          <span className="sr-only">Open menu</span>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-4 pt-6">
          <SheetHeader className="sr-only">
            <SheetTitle>LegiFlow Navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent
            pathname={pathname}
            userLabel={userLabel}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="flex mt-16 min-h-[calc(100vh-4rem)] w-full">
        <aside className="hidden md:flex w-64 flex-col fixed top-16 bottom-0 left-0 p-3 bg-gradient-to-b from-card/60 to-card/20 border-r border-border/50">
          <SidebarContent pathname={pathname} userLabel={userLabel} />
        </aside>
        <main className="flex-1 md:ml-64 p-4 sm:p-7 overflow-y-auto w-full">
          {children}
        </main>
      </div>
      <SmartAssistant />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider defaultTheme="dark">
        <AuthenticatedShell>{children}</AuthenticatedShell>
        <Toaster />
      </ThemeProvider>
    </AuthProvider>
  );
}
