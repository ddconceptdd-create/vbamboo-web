'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps, MouseEvent } from 'react';

/**
 * Link with a light page transition: the page fades out (480ms) before the route changes.
 * Ordinary link behaviour is kept (new tab, modifier keys, reduced motion → plain navigation).
 */
export default function TransitionLink({ href, onClick, ...rest }: ComponentProps<typeof Link>) {
  const router = useRouter();
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    const root = document.documentElement;
    root.classList.add('is-leaving');
    window.setTimeout(() => {
      router.push(typeof href === 'string' ? href : (href.pathname ?? '/'));
      window.setTimeout(() => root.classList.remove('is-leaving'), 60);
    }, 480);
  };
  return <Link href={href} onClick={go} {...rest} />;
}
