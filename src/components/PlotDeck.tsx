import { useEffect, useState } from 'react';
import type { PlotCard } from '../lib/story-engine';

interface PlotDeckProps {
  cards: PlotCard[];
  currentIndex: number;
  disabled: boolean;
  likedCount: number;
  passedCount: number;
  selectedCardId: string | null;
  onLike: (card: PlotCard) => void;
  onPass: (card: PlotCard) => void;
  onReset: () => void;
  onSwipePreviewChange?: (preview: SwipePreview | null) => void;
}

export interface SwipePreview {
  direction: 'left' | 'right';
  intensity: number;
}

interface DragState {
  active: boolean;
  startX: number;
  startY: number;
  x: number;
  y: number;
  exit: 'left' | 'right' | null;
}

const initialDrag: DragState = {
  active: false,
  startX: 0,
  startY: 0,
  x: 0,
  y: 0,
  exit: null
};

export function PlotDeck({
  cards,
  currentIndex,
  disabled,
  likedCount,
  passedCount,
  selectedCardId,
  onLike,
  onPass,
  onReset,
  onSwipePreviewChange
}: PlotDeckProps) {
  const [drag, setDrag] = useState<DragState>(initialDrag);
  const topCard = cards[currentIndex];
  const visibleCards = cards.slice(currentIndex, currentIndex + 3);
  const swipeStrength = Math.min(1, Math.abs(drag.x) / 140);
  const swipeDirection = drag.x > 0 ? 'right' : drag.x < 0 ? 'left' : null;
  const likeOpacity = Math.max(0, drag.x / 140);
  const passOpacity = Math.max(0, -drag.x / 140);

  const syncSwipePreview = (preview: SwipePreview | null) => {
    onSwipePreviewChange?.(preview);
  };

  useEffect(() => {
    setDrag(initialDrag);
    syncSwipePreview(null);
  }, [currentIndex]);

  const dismiss = (direction: 'left' | 'right') => {
    if (!topCard || disabled) {
      return;
    }

    setDrag((current) => ({
      ...current,
      active: false,
      exit: direction
    }));
    syncSwipePreview({
      direction,
      intensity: 1
    });

    window.setTimeout(() => {
      if (direction === 'right') {
        onLike(topCard);
      } else {
        onPass(topCard);
      }
      setDrag(initialDrag);
      syncSwipePreview(null);
    }, 180);
  };

  if (!topCard) {
    return (
      <section className="panel deck-panel">
        <div className="deck-header">
          <div>
            <p className="eyebrow">Swipe Feed</p>
            <h2>卡池已刷完</h2>
          </div>
          <button className="ghost-button" onClick={onReset}>
            重置卡池
          </button>
        </div>
        <div className="deck-empty">
          <p>本轮 8 张 plot card 已展示完毕，可以重置后重新试刷，或者继续在右侧打磨当前故事。</p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel deck-panel">
      <div className="deck-header">
        <div>
          <p className="eyebrow">Swipe Feed</p>
          <h2>高钩子 plot card</h2>
        </div>
        <div className="deck-stats">
          <span>已选 {likedCount}</span>
          <span>跳过 {passedCount}</span>
        </div>
      </div>

      <div className="deck-stage">
        {visibleCards
          .slice()
          .reverse()
          .map((card, reversedIndex) => {
            const stackIndex = visibleCards.length - 1 - reversedIndex;
            const isTop = stackIndex === 0;
            const isSelected = selectedCardId === card.id;

            let transform = `translateY(${stackIndex * 14}px) scale(${1 - stackIndex * 0.045})`;

            if (isTop) {
              const dragRotate = drag.x / 18;
              const exitTransform =
                drag.exit === 'right'
                  ? 'translateX(640px) rotate(18deg)'
                  : drag.exit === 'left'
                    ? 'translateX(-640px) rotate(-18deg)'
                    : `translate(${drag.x}px, ${drag.y}px) rotate(${dragRotate}deg)`;
              transform = exitTransform;
            }

            return (
              <article
                key={card.id}
                className={`deck-card ${isTop ? 'is-top' : ''} ${isSelected ? 'is-selected' : ''}`}
                style={{ transform, zIndex: visibleCards.length - stackIndex }}
                onPointerDown={(event) => {
                  if (!isTop || disabled) {
                    return;
                  }
                  event.currentTarget.setPointerCapture(event.pointerId);
                  syncSwipePreview(null);
                  setDrag({
                    active: true,
                    startX: event.clientX,
                    startY: event.clientY,
                    x: 0,
                    y: 0,
                    exit: null
                  });
                }}
                onPointerMove={(event) => {
                  if (!isTop || disabled || !drag.active) {
                    return;
                  }
                  const x = event.clientX - drag.startX;
                  const y = event.clientY - drag.startY;
                  const direction = x > 0 ? 'right' : x < 0 ? 'left' : null;

                  syncSwipePreview(
                    direction
                      ? {
                          direction,
                          intensity: Math.min(1, Math.abs(x) / 140)
                        }
                      : null
                  );

                  setDrag((current) => ({
                    ...current,
                    x,
                    y
                  }));
                }}
                onPointerUp={() => {
                  if (!isTop || disabled) {
                    return;
                  }

                  if (drag.x > 120) {
                    dismiss('right');
                    return;
                  }

                  if (drag.x < -120) {
                    dismiss('left');
                    return;
                  }

                  setDrag(initialDrag);
                  syncSwipePreview(null);
                }}
                onPointerCancel={() => {
                  setDrag(initialDrag);
                  syncSwipePreview(null);
                }}
              >
                {isTop ? (
                  <>
                    <div className="vote vote-like" style={{ opacity: likeOpacity }}>
                      PICK
                    </div>
                    <div className="vote vote-pass" style={{ opacity: passOpacity }}>
                      PASS
                    </div>
                  </>
                ) : null}

                <div className="card-glow" />
                <div className="card-topline">
                  <span>{card.genre}</span>
                  <span>{card.coreTrope}</span>
                </div>
                <h3>{card.title}</h3>
                <p className="card-hook">{card.hook}</p>
                <div className="tag-row">
                  {card.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="card-footer">
                  <span>右滑解锁试读</span>
                  <span>{isSelected ? '当前故事' : `${currentIndex + stackIndex + 1}/${cards.length}`}</span>
                </div>
              </article>
            );
          })}
      </div>

      <div className="deck-actions">
        <button
          className="secondary-button"
          disabled={disabled}
          onClick={() => dismiss('left')}
        >
          左滑跳过
        </button>
        <button
          className="primary-button"
          disabled={disabled}
          onClick={() => dismiss('right')}
        >
          右滑试读
        </button>
      </div>
    </section>
  );
}
