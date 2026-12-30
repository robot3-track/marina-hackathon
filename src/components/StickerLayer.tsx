import React, { useEffect, useRef, useState } from 'react';

export interface StickerItem {
  id: string;
  src: string;
  alt: string;
  visibilityClass: string;
  sizeClass: string;
  xPct: number;
  yPct: number;
  vx: number;
  vy: number;
  rotate: number;
  spin: number;
}

interface StickerPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeed: number;
  rotate: number;
  spin: number;
  initialized: boolean;
  isDragging: boolean;
  moved: boolean;
  isHovered: boolean;
  dragOffsetX: number;
  dragOffsetY: number;
  lastPointerX: number;
  lastPointerY: number;
  lastPointerTime: number;
  releaseVx: number;
  releaseVy: number;
  lastObstacleBounce: number;
}

/**
 * Default Hack Club sticker set for the hero section.
 * Density scales down progressively on smaller viewports so mobile stays uncluttered.
 */
export const HERO_STICKERS: StickerItem[] = [
  {
    id: 'boba-dino',
    src: '/assets/aistudio/download_a7776f47.webp',
    alt: 'Hack Club boba dino sticker',
    visibilityClass: 'block',
    sizeClass: 'w-12 sm:w-14 lg:w-16',
    xPct: 0.84,
    yPct: 0.05,
    vx: -11,
    vy: 8,
    rotate: 9,
    spin: 1.6,
  },
  {
    id: 'hack-club-h',
    src: '/assets/aistudio/download_bc3de3df.webp',
    alt: 'Hack Club icon sticker',
    visibilityClass: 'hidden sm:block',
    sizeClass: 'w-11 lg:w-12',
    xPct: 0.025,
    yPct: 0.84,
    vx: 10,
    vy: -9,
    rotate: -12,
    spin: -1.8,
  },
  {
    id: 'flag-dino',
    src: '/assets/aistudio/download_c2239f04.webp',
    alt: 'Hack Club waving flag sticker',
    visibilityClass: 'hidden md:block',
    sizeClass: 'w-14 lg:w-16',
    xPct: 0.44,
    yPct: 0.05,
    vx: 12,
    vy: 7,
    rotate: -7,
    spin: 1.3,
  },
  {
    id: 'retro-mac',
    src: '/assets/aistudio/download_ec31a759.webp',
    alt: 'Retro hack computer sticker',
    visibilityClass: 'hidden lg:block',
    sizeClass: 'w-14',
    xPct: 0.90,
    yPct: 0.82,
    vx: -12,
    vy: -8,
    rotate: 10,
    spin: -1.4,
  },
  {
    id: 'jp-logo',
    src: '/assets/aistudio/download_d988dab7.webp',
    alt: 'Japanese Hack Club sticker',
    visibilityClass: 'hidden xl:block',
    sizeClass: 'w-16',
    xPct: 0.025,
    yPct: 0.06,
    vx: 9,
    vy: 10,
    rotate: -8,
    spin: 1.5,
  },
  {
    id: 'enjoy-hc',
    src: '/assets/aistudio/download_4edc41a8.webp',
    alt: 'Enjoy Hack Club sticker',
    visibilityClass: 'hidden xl:block',
    sizeClass: 'w-16',
    xPct: 0.36,
    yPct: 0.88,
    vx: -10,
    vy: -7,
    rotate: 6,
    spin: -1.2,
  },
  {
    id: 'hc-inside',
    src: '/assets/aistudio/download_fee3ef88.webp',
    alt: 'Hack Club Inside chip sticker',
    visibilityClass: 'hidden xl:block',
    sizeClass: 'w-14',
    xPct: 0.94,
    yPct: 0.44,
    vx: -8,
    vy: 11,
    rotate: -11,
    spin: 1.4,
  },
  {
    id: 'sled-dino',
    src: '/assets/aistudio/download_33554d9c.webp',
    alt: 'Sledding Hack Club dino sticker',
    visibilityClass: 'hidden 2xl:block',
    sizeClass: 'w-16',
    xPct: 0.16,
    yPct: 0.87,
    vx: 11,
    vy: -8,
    rotate: 8,
    spin: -1.5,
  },
];

interface StickerLayerProps {
  stickers?: StickerItem[];
  idleOpacity?: number;
}

const EDGE_PADDING = 8;
const OBSTACLE_PADDING = 8;
const MAX_ROTATION = 22;

export const StickerLayer: React.FC<StickerLayerProps> = ({
  stickers = HERO_STICKERS,
  idleOpacity = 0.5,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const elRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const physicsRef = useRef<Record<string, StickerPhysics>>({});
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [grabbedId, setGrabbedId] = useState<string | null>(null);

  // Initialize physics state records for all configured stickers
  stickers.forEach((sticker) => {
    if (!physicsRef.current[sticker.id]) {
      const baseSpeed = Math.max(8, Math.hypot(sticker.vx, sticker.vy));
      physicsRef.current[sticker.id] = {
        x: 0,
        y: 0,
        vx: sticker.vx,
        vy: sticker.vy,
        baseSpeed,
        rotate: sticker.rotate,
        spin: sticker.spin,
        initialized: false,
        isDragging: false,
        moved: false,
        isHovered: false,
        dragOffsetX: 0,
        dragOffsetY: 0,
        lastPointerX: 0,
        lastPointerY: 0,
        lastPointerTime: 0,
        releaseVx: 0,
        releaseVy: 0,
        lastObstacleBounce: 0,
      };
    }
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const parentSection = container.parentElement;
    const prefersReducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;
    let lastTime = performance.now();

    const applyTransform = (el: HTMLDivElement, p: StickerPhysics) => {
      const scale = p.isDragging ? 1.18 : p.isHovered ? 1.12 : 1;
      el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rotate}deg) scale(${scale})`;
    };

    const getObstacles = (containerRect: DOMRect) => {
      if (!parentSection) return [];
      const nodes = parentSection.querySelectorAll('[data-sticker-obstacle]');
      const rects: { left: number; top: number; right: number; bottom: number }[] = [];
      nodes.forEach((node) => {
        const r = node.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        rects.push({
          left: r.left - containerRect.left - OBSTACLE_PADDING,
          top: r.top - containerRect.top - OBSTACLE_PADDING,
          right: r.right - containerRect.left + OBSTACLE_PADDING,
          bottom: r.bottom - containerRect.top + OBSTACLE_PADDING,
        });
      });
      return rects;
    };

    const ensureInitialPositions = () => {
      const containerRect = container.getBoundingClientRect();
      if (containerRect.width === 0 || containerRect.height === 0) return;

      stickers.forEach((sticker) => {
        const el = elRefs.current[sticker.id];
        const p = physicsRef.current[sticker.id];
        if (!el || !p || el.offsetParent === null) return;

        const w = el.offsetWidth || 56;
        const h = el.offsetHeight || 56;
        const maxX = Math.max(EDGE_PADDING, containerRect.width - w - EDGE_PADDING);
        const maxY = Math.max(EDGE_PADDING, containerRect.height - h - EDGE_PADDING);

        if (!p.initialized) {
          p.x = Math.min(maxX, Math.max(EDGE_PADDING, sticker.xPct * containerRect.width));
          p.y = Math.min(maxY, Math.max(EDGE_PADDING, sticker.yPct * containerRect.height));
          p.initialized = true;
          applyTransform(el, p);
        } else {
          p.x = Math.min(maxX, Math.max(EDGE_PADDING, p.x));
          p.y = Math.min(maxY, Math.max(EDGE_PADDING, p.y));
        }
      });
    };

    ensureInitialPositions();
    window.addEventListener('resize', ensureInitialPositions, { passive: true });

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const containerRect = container.getBoundingClientRect();
      const cW = containerRect.width;
      const cH = containerRect.height;

      if (cW > 0 && cH > 0) {
        const obstacles = getObstacles(containerRect);
        const visible: {
          id: string;
          el: HTMLDivElement;
          p: StickerPhysics;
          w: number;
          h: number;
        }[] = [];

        stickers.forEach((sticker) => {
          const el = elRefs.current[sticker.id];
          const p = physicsRef.current[sticker.id];
          if (!el || !p || el.offsetParent === null) return;

          const w = el.offsetWidth || 56;
          const h = el.offsetHeight || 56;

          if (!p.initialized) {
            const maxX = Math.max(EDGE_PADDING, cW - w - EDGE_PADDING);
            const maxY = Math.max(EDGE_PADDING, cH - h - EDGE_PADDING);
            p.x = Math.min(maxX, Math.max(EDGE_PADDING, sticker.xPct * cW));
            p.y = Math.min(maxY, Math.max(EDGE_PADDING, sticker.yPct * cH));
            p.initialized = true;
          }

          visible.push({ id: sticker.id, el, p, w, h });
        });

        // Update positions and bounce off section edges & text obstacles
        for (const item of visible) {
          const { el, p, w, h } = item;

          if (p.isDragging) {
            applyTransform(el, p);
            continue;
          }

          if (!prefersReducedMotion && !p.isHovered) {
            // Gently relax speed back to calm ambient drift after a user toss
            const speed = Math.hypot(p.vx, p.vy);
            if (speed > p.baseSpeed * 1.15) {
              const damp = 1 - Math.min(0.9, dt * 1.6);
              p.vx *= damp;
              p.vy *= damp;
              const newSpeed = Math.hypot(p.vx, p.vy);
              if (newSpeed < p.baseSpeed) {
                const factor = p.baseSpeed / Math.max(0.01, newSpeed);
                p.vx *= factor;
                p.vy *= factor;
              }
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rotate += p.spin * dt;
            if (p.rotate > MAX_ROTATION || p.rotate < -MAX_ROTATION) {
              p.rotate = Math.max(-MAX_ROTATION, Math.min(MAX_ROTATION, p.rotate));
              p.spin = -p.spin;
            }

            // Bounce off container edges
            const minX = EDGE_PADDING;
            const minY = EDGE_PADDING;
            const maxX = Math.max(minX, cW - w - EDGE_PADDING);
            const maxY = Math.max(minY, cH - h - EDGE_PADDING);

            if (p.x <= minX) {
              p.x = minX;
              p.vx = Math.abs(p.vx);
              p.spin = Math.abs(p.spin) || 1.4;
            } else if (p.x >= maxX) {
              p.x = maxX;
              p.vx = -Math.abs(p.vx);
              p.spin = -(Math.abs(p.spin) || 1.4);
            }

            if (p.y <= minY) {
              p.y = minY;
              p.vy = Math.abs(p.vy);
            } else if (p.y >= maxY) {
              p.y = maxY;
              p.vy = -Math.abs(p.vy);
            }

            // Bounce off text/media obstacles
            for (const obs of obstacles) {
              const overlapX = Math.min(p.x + w, obs.right) - Math.max(p.x, obs.left);
              const overlapY = Math.min(p.y + h, obs.bottom) - Math.max(p.y, obs.top);

              if (overlapX > 0 && overlapY > 0) {
                // Avoid pinning inside large obstacles during resize/initial spawn
                const sCx = p.x + w / 2;
                const sCy = p.y + h / 2;
                const oCx = (obs.left + obs.right) / 2;
                const oCy = (obs.top + obs.bottom) / 2;

                if (overlapX < overlapY) {
                  if (sCx < oCx) {
                    p.x = Math.max(minX, obs.left - w);
                    p.vx = -Math.abs(p.vx);
                  } else {
                    p.x = Math.min(maxX, obs.right);
                    p.vx = Math.abs(p.vx);
                  }
                } else {
                  if (sCy < oCy) {
                    p.y = Math.max(minY, obs.top - h);
                    p.vy = -Math.abs(p.vy);
                  } else {
                    p.y = Math.min(maxY, obs.bottom);
                    p.vy = Math.abs(p.vy);
                  }
                }

                if (now - p.lastObstacleBounce > 220) {
                  p.spin = -p.spin;
                  p.lastObstacleBounce = now;
                }
              }
            }
          }

          applyTransform(el, p);
        }

        // Gentle sticker-to-sticker bounce so stickers don't stack on top of each other
        if (!prefersReducedMotion) {
          for (let i = 0; i < visible.length; i++) {
            for (let j = i + 1; j < visible.length; j++) {
              const a = visible[i];
              const b = visible[j];
              if (a.p.isDragging || b.p.isDragging) continue;

              const ax = a.p.x + a.w / 2;
              const ay = a.p.y + a.h / 2;
              const bx = b.p.x + b.w / 2;
              const by = b.p.y + b.h / 2;
              const dx = bx - ax;
              const dy = by - ay;
              const dist = Math.hypot(dx, dy);
              const minDist = (Math.max(a.w, a.h) + Math.max(b.w, b.h)) * 0.48;

              if (dist > 0.01 && dist < minDist) {
                const nx = dx / dist;
                const ny = dy / dist;
                const push = (minDist - dist) / 2;
                a.p.x -= nx * push;
                a.p.y -= ny * push;
                b.p.x += nx * push;
                b.p.y += ny * push;

                const dvx = a.p.vx - b.p.vx;
                const dvy = a.p.vy - b.p.vy;
                const dot = dvx * nx + dvy * ny;
                if (dot > 0) {
                  a.p.vx -= dot * nx;
                  a.p.vy -= dot * ny;
                  b.p.vx += dot * nx;
                  b.p.vy += dot * ny;
                }
              }
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', ensureInitialPositions);
    };
  }, [stickers]);

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: StickerItem
  ) => {
    const container = containerRef.current;
    const p = physicsRef.current[sticker.id];
    if (!container || !p) return;

    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    p.isDragging = true;
    p.moved = true;
    p.dragOffsetX = px - p.x;
    p.dragOffsetY = py - p.y;
    p.lastPointerX = px;
    p.lastPointerY = py;
    p.lastPointerTime = performance.now();
    p.releaseVx = 0;
    p.releaseVy = 0;

    setGrabbedId(sticker.id);
  };

  const handlePointerMove = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: StickerItem
  ) => {
    const container = containerRef.current;
    const el = elRefs.current[sticker.id];
    const p = physicsRef.current[sticker.id];
    if (!container || !el || !p || !p.isDragging) return;

    const rect = container.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const now = performance.now();
    const dt = Math.max(0.008, (now - p.lastPointerTime) / 1000);

    const w = el.offsetWidth || 56;
    const h = el.offsetHeight || 56;
    const maxX = Math.max(EDGE_PADDING, rect.width - w - EDGE_PADDING);
    const maxY = Math.max(EDGE_PADDING, rect.height - h - EDGE_PADDING);

    p.x = Math.min(maxX, Math.max(EDGE_PADDING, px - p.dragOffsetX));
    p.y = Math.min(maxY, Math.max(EDGE_PADDING, py - p.dragOffsetY));

    p.releaseVx = (px - p.lastPointerX) / dt;
    p.releaseVy = (py - p.lastPointerY) / dt;
    p.lastPointerX = px;
    p.lastPointerY = py;
    p.lastPointerTime = now;
  };

  const handlePointerUp = (
    e: React.PointerEvent<HTMLDivElement>,
    sticker: StickerItem
  ) => {
    const p = physicsRef.current[sticker.id];
    if (!p || !p.isDragging) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    p.isDragging = false;
    setGrabbedId((curr) => (curr === sticker.id ? null : curr));

    const tossSpeed = Math.hypot(p.releaseVx, p.releaseVy);
    if (tossSpeed > 25) {
      // Gently carry the user's drag direction, capped calm so it smoothly settles into slow drift
      const clamped = Math.min(48, tossSpeed * 0.22);
      p.vx = (p.releaseVx / tossSpeed) * clamped;
      p.vy = (p.releaseVy / tossSpeed) * clamped;
    } else if (Math.hypot(p.vx, p.vy) < p.baseSpeed * 0.6) {
      p.vx = sticker.vx;
      p.vy = sticker.vy;
    }
  };

  return (
    <div
      ref={containerRef}
      aria-label="Interactive chapter stickers"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      {stickers.map((sticker) => {
        const isGrabbed = grabbedId === sticker.id;
        const isHovered = hoveredId === sticker.id;

        return (
          <div
            key={sticker.id}
            ref={(node) => {
              elRefs.current[sticker.id] = node;
            }}
            onPointerDown={(e) => handlePointerDown(e, sticker)}
            onPointerMove={(e) => handlePointerMove(e, sticker)}
            onPointerUp={(e) => {
              handlePointerUp(e, sticker);
              const p = physicsRef.current[sticker.id];
              if (p) p.isHovered = false;
              setHoveredId((curr) => (curr === sticker.id ? null : curr));
            }}
            onPointerCancel={(e) => {
              handlePointerUp(e, sticker);
              const p = physicsRef.current[sticker.id];
              if (p) p.isHovered = false;
              setHoveredId((curr) => (curr === sticker.id ? null : curr));
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') {
                const p = physicsRef.current[sticker.id];
                if (p) p.isHovered = true;
                setHoveredId(sticker.id);
              }
            }}
            onPointerLeave={() => {
              const p = physicsRef.current[sticker.id];
              if (p) p.isHovered = false;
              setHoveredId((curr) => (curr === sticker.id ? null : curr));
            }}
            title="Drag me!"
            style={{
              opacity: isGrabbed || isHovered ? 1 : idleOpacity,
              zIndex: isGrabbed ? 50 : 20,
              willChange: 'transform',
              touchAction: 'none',
            }}
            className={`pointer-events-auto absolute top-0 left-0 cursor-grab active:cursor-grabbing select-none drop-shadow-lg transition-opacity duration-300 ${sticker.visibilityClass}`}
          >
            <img
              src={sticker.src}
              alt={sticker.alt}
              draggable={false}
              className={`${sticker.sizeClass} h-auto object-contain pointer-events-none`}
            />
          </div>
        );
      })}
    </div>
  );
};
