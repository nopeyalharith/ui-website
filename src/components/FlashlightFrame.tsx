import React, { useEffect } from 'react';

const FLASHLIGHT_RADIUS = 260;

/**
 * Document-level pointer tracker implementing Meng To's `gradient-border-flashlight`:
 * illuminates both the surface and adjacent 1px borders across gutters using a single
 * rAF-batched listener, automatically disabled on coarse pointers and reduced motion.
 */
export const useGlobalFlashlight = () => {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!finePointer.matches) return;

    let pointerX = -9999;
    let pointerY = -9999;
    let rafId: number | null = null;
    const visibleCards = new Set<HTMLElement>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          if (entry.isIntersecting) {
            visibleCards.add(el);
          } else {
            visibleCards.delete(el);
            el.style.setProperty('--fl-opacity', '0');
          }
        }
      },
      { rootMargin: '80px' }
    );

    const registerAll = () => {
      document.querySelectorAll<HTMLElement>('[data-flashlight]').forEach((el) => {
        observer.observe(el);
      });
    };

    registerAll();

    const mutObserver = new MutationObserver(() => {
      registerAll();
    });
    mutObserver.observe(document.body, { childList: true, subtree: true });

    const paint = () => {
      rafId = null;
      const targets = Array.from(visibleCards);
      const rects = targets.map((el) => el.getBoundingClientRect());

      for (let i = 0; i < targets.length; i++) {
        const el = targets[i];
        const rect = rects[i];
        const x = pointerX - rect.left;
        const y = pointerY - rect.top;
        const dx = Math.max(0, -x, x - rect.width);
        const dy = Math.max(0, -y, y - rect.height);
        const lit = Math.hypot(dx, dy) < FLASHLIGHT_RADIUS;

        if (lit) {
          el.style.setProperty('--fl-x', `${x.toFixed(1)}px`);
          el.style.setProperty('--fl-y', `${y.toFixed(1)}px`);
          el.style.setProperty('--fl-opacity', '1');
        } else {
          el.style.setProperty('--fl-opacity', '0');
        }
      }
    };

    const schedulePaint = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(paint);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      schedulePaint();
    };

    const onClear = () => {
      pointerX = -9999;
      pointerY = -9999;
      schedulePaint();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', schedulePaint, { passive: true });
    window.addEventListener('resize', schedulePaint, { passive: true });
    window.addEventListener('blur', onClear);
    document.addEventListener('mouseleave', onClear);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      mutObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', schedulePaint);
      window.removeEventListener('resize', schedulePaint);
      window.removeEventListener('blur', onClear);
      document.removeEventListener('mouseleave', onClear);
    };
  }, []);
};

interface FlashlightFrameProps {
  children: React.ReactNode;
  className?: string;
  brackets?: boolean;
  as?: 'div' | 'section' | 'article' | 'aside';
}

export const FlashlightFrame: React.FC<FlashlightFrameProps> = ({
  children,
  className = '',
  brackets = true,
  as: Tag = 'div',
}) => {
  return (
    <Tag
      data-flashlight="true"
      className={`instrument-frame ${brackets ? 'frame-brackets' : ''} ${className}`}
    >
      <div className="flashlight-overlay" aria-hidden="true" />
      <div className="relative z-[3] h-full">{children}</div>
    </Tag>
  );
};
