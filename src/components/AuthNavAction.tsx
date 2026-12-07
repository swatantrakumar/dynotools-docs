'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LogIn, LogOut, UserCheck, Loader2 } from 'lucide-react';
import type { DocsUser } from '@/lib/auth';

interface AuthNavActionProps {
  initialUser: DocsUser | null;
  variant?: 'navbar' | 'sidebar';
}

export function AuthNavAction({
  initialUser,
  variant = 'navbar',
}: AuthNavActionProps) {
  const [user, setUser] = useState<DocsUser | null>(initialUser);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
    } finally {
      setUser(null);
      window.location.assign('/');
    }
  }

  if (variant === 'sidebar') {
    if (!user) {
      return (
        <Link
          href="/signin"
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-fd-primary px-3 py-2 text-xs font-semibold text-fd-primary-foreground transition hover:opacity-90"
        >
          <LogIn className="h-3.5 w-3.5" />
          Sign In
        </Link>
      );
    }

    return (
      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-fd-border bg-fd-secondary/50 px-3 py-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-fd-foreground truncate">
            <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span className="truncate">{user.name || user.email}</span>
          </div>
          {user.name && (
            <div className="text-[11px] text-fd-muted-foreground truncate">
              {user.email}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          title="Sign Out"
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-fd-border bg-fd-background px-2 py-1 text-xs font-medium text-fd-foreground transition hover:bg-fd-accent disabled:opacity-60 cursor-pointer"
        >
          {signingOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
          <span>Out</span>
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/signin"
        className="inline-flex items-center gap-1.5 rounded-full bg-fd-primary px-3.5 py-1.5 text-xs font-semibold text-fd-primary-foreground shadow-sm transition hover:opacity-90 whitespace-nowrap"
      >
        <LogIn className="h-3.5 w-3.5" />
        <span>Sign In</span>
      </Link>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <span
        title={user.email}
        className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-secondary/60 px-2.5 py-1 text-xs font-medium text-fd-foreground max-w-[180px] truncate"
      >
        <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        <span className="truncate">{user.name || user.email}</span>
      </span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={signingOut}
        className="inline-flex items-center gap-1.5 rounded-full border border-fd-border bg-fd-card px-3 py-1.5 text-xs font-medium text-fd-foreground transition hover:bg-fd-accent disabled:opacity-60 cursor-pointer whitespace-nowrap"
      >
        {signingOut ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <LogOut className="h-3.5 w-3.5" />
        )}
        <span>Sign Out</span>
      </button>
    </div>
  );
}
