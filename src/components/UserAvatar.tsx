'use client';

import { useState } from 'react';

import { gravatarUrl, resolveAvatarSrc } from '@/lib/robotAvatar';

interface UserAvatarProps {
  userId?: string;
  email?: string;
  username?: string | null;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}

function AvatarImage({
  primarySrc,
  gravatarFallback,
  size,
  className,
}: {
  primarySrc: string;
  gravatarFallback: string | null;
  size: number;
  className: string;
}) {
  const [useGravatar, setUseGravatar] = useState(false);
  const src = useGravatar && gravatarFallback ? gravatarFallback : primarySrc;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={`rounded-lg object-cover ring-1 ring-zinc-200 dark:ring-zinc-700 ${className}`}
      onError={() => {
        if (gravatarFallback && !useGravatar) setUseGravatar(true);
      }}
    />
  );
}

export function UserAvatar({ userId, email, username, avatarUrl, size = 64, className = '' }: UserAvatarProps) {
  const seed = email || username || userId || 'mindtune';
  const primarySrc = resolveAvatarSrc(seed, avatarUrl, userId, size);
  const gravatarFallback =
    email?.trim() && !primarySrc.includes('gravatar.com') ? gravatarUrl(email, size) : null;

  return (
    <AvatarImage
      key={primarySrc}
      primarySrc={primarySrc}
      gravatarFallback={gravatarFallback}
      size={size}
      className={className}
    />
  );
}
