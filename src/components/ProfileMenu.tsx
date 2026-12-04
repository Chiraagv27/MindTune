'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { UserAvatar } from '@/components/UserAvatar';
import { profileGreetingName } from '@/lib/profileGreeting';
import { appBarIconBtn } from '@/lib/ui/classes';

interface ProfileMenuProps {
  userId?: string;
  userEmail?: string;
  username?: string | null;
  avatarUrl?: string | null;
}

export function ProfileMenu({ userId, userEmail, username, avatarUrl }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });

  const signedIn = Boolean(userId);
  const greetingName = profileGreetingName(username, userEmail);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const update = () => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open]);

  if (!signedIn) {
    return (
      <Link href="/?auth=login" className={`${appBarIconBtn} opacity-80 hover:opacity-100`} title="Sign in">
        <UserAvatar size={32} className="h-full w-full !ring-0 rounded-full" />
      </Link>
    );
  }

  const dropdown =
    open && mounted ? (
      <>
        <div className="fixed inset-0 z-[200]" onClick={() => setOpen(false)} aria-hidden />
        <div
          role="dialog"
          aria-label="Profile"
          className="fixed z-[201] w-[17.5rem] rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-xl"
          style={{ top: menuPos.top, right: menuPos.right }}
        >
          <div className="flex items-center gap-3">
            <UserAvatar
              userId={userId}
              email={userEmail}
              username={username}
              avatarUrl={avatarUrl}
              size={48}
              className="h-12 w-12 shrink-0 !rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <p className="text-base font-semibold leading-snug text-zinc-50">Hi {greetingName}!</p>
              {userEmail ? <p className="truncate text-xs text-zinc-500">{userEmail}</p> : null}
            </div>
          </div>
        </div>
      </>
    ) : null;

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`${appBarIconBtn}${open ? ' border-sky-500/50 bg-zinc-800' : ''}`.trim()}
        title="Profile"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <UserAvatar
          userId={userId}
          email={userEmail}
          username={username}
          avatarUrl={avatarUrl}
          size={32}
          className="h-full w-full !ring-0 rounded-full"
        />
      </button>
      {mounted && dropdown ? createPortal(dropdown, document.body) : null}
    </div>
  );
}
