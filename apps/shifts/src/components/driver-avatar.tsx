'use client';

import { useMemo } from 'react';
import { UserRound } from 'lucide-react';
import { cn, foldNameKey } from '@/lib/utils';

export function DriverAvatar({
  name,
  avatarUrl,
  size = 'md',
  className,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const initial = useMemo(() => {
    const trimmed = name.trim();
    return trimmed ? trimmed.charAt(0).toLocaleUpperCase('tr-TR') : '?';
  }, [name]);

  const sizeClass = {
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-lg',
    xl: 'h-20 w-20 text-2xl',
  }[size];

  const iconSize = { sm: 14, md: 18, lg: 24, xl: 32 }[size];

  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name}
        className={cn(
          'shrink-0 rounded-full object-cover ring-1 ring-border/70',
          sizeClass,
          className
        )}
      />
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand/20 font-bold text-brand-dark ring-1 ring-border/50',
        sizeClass,
        className
      )}
      aria-hidden={!name}
    >
      {name.trim() ? initial : <UserRound style={{ width: iconSize, height: iconSize }} />}
    </span>
  );
}

export function avatarForName(
  avatars: Record<string, string>,
  name: string
): string | null {
  if (!name.trim()) return null;
  return avatars[foldNameKey(name)] ?? null;
}
