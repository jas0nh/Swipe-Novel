import { useEffect, useState } from 'react';
import { PlotDeck } from './components/PlotDeck';
import {
  ReadingChatColumn,
  ReadingStoryColumn,
  ReadingWorkspace,
  type ChatMessage
} from './components/ReadingWorkspace';
import { type SwipePreview } from './components/PlotDeck';
import { seedPlotCards } from './data/seedCards';
import { createStoryEngine, type PlotCard, type StorySession } from './lib/story-engine';

const storyEngine = createStoryEngine();

function messageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

type MobileTab = 'home' | 'discover' | 'read' | 'chat';

export default function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likedCards, setLikedCards] = useState<PlotCard[]>([]);
  const [passedCards, setPassedCards] = useState<PlotCard[]>([]);
  const [session, setSession] = useState<StorySession | null>(null);
  const [pendingCard, setPendingCard] = useState<PlotCard | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('home');
  const [isMobile, setIsMobile] = useState(false);
  const [mobileSwipePreview, setMobileSwipePreview] = useState<SwipePreview | null>(null);

  const activeCard = session?.card ?? pendingCard;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 720px)');

    const update = () => {
      setIsMobile(media.matches);
    };

    update();
    media.addEventListener('change', update);

    return () => {
      media.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (mobileTab !== 'discover' && mobileSwipePreview) {
      setMobileSwipePreview(null);
    }
  }, [mobileTab, mobileSwipePreview]);

  const handlePass = (card: PlotCard) => {
    setPassedCards((current) => [card, ...current].slice(0, 6));
    setCurrentIndex((value) => value + 1);
  };

  const handleLike = async (card: PlotCard) => {
    setLikedCards((current) => [card, ...current].slice(0, 6));
    setCurrentIndex((value) => value + 1);
    setPendingCard(card);
    setSession(null);
    setMobileTab('read');
    setMessages([
      {
        id: messageId(),
        role: 'assistant',
        content: `正在基于「${card.title}」生成首章试读和可调参数。`
      }
    ]);
    setBusyLabel('生成试读中');

    const turn = await storyEngine.start(card);
    setSession(turn.session);
    setPendingCard(null);
    setMessages([
      {
        id: messageId(),
        role: 'assistant',
        content: turn.assistantMessage
      }
    ]);
    setBusyLabel(null);
  };

  const pushPrompt = async (prompt: string) => {
    if (!session || busyLabel) {
      return;
    }

    setMessages((current) => [
      ...current,
      {
        id: messageId(),
        role: 'user',
        content: prompt
      }
    ]);
    setBusyLabel('重写故事中');

    const turn = await storyEngine.customize(session, prompt);
    setSession(turn.session);
    setMessages((current) => [
      ...current,
      {
        id: messageId(),
        role: 'assistant',
        content: turn.assistantMessage
      }
    ]);
    setBusyLabel(null);
  };

  const handleContinue = async () => {
    if (!session || busyLabel) {
      return;
    }

    setBusyLabel('继续推进中');
    const turn = await storyEngine.continueStory(session);
    setSession(turn.session);
    setMessages((current) => [
      ...current,
      {
        id: messageId(),
        role: 'assistant',
        content: turn.assistantMessage
      }
    ]);
    setBusyLabel(null);
  };

  const handleRegenerate = async () => {
    if (!session || busyLabel) {
      return;
    }

    setBusyLabel('重写 opening 中');
    const turn = await storyEngine.regenerate(session);
    setSession(turn.session);
    setMessages((current) => [
      ...current,
      {
        id: messageId(),
        role: 'assistant',
        content: turn.assistantMessage
      }
    ]);
    setBusyLabel(null);
  };

  const handleResetDeck = () => {
    setCurrentIndex(0);
    setLikedCards([]);
    setPassedCards([]);
    setMobileTab('home');
  };

  const mobileTabs: Array<{ id: MobileTab; label: string; hint: string }> = [
    { id: 'home', label: 'Home', hint: 'Start' },
    { id: 'discover', label: '卡池', hint: 'Swipe' },
    { id: 'read', label: '试读', hint: 'Read' },
    { id: 'chat', label: '聊天', hint: 'Steer' }
  ];

  const mobileSwipeTintStyle =
    mobileSwipePreview && mobileTab === 'discover'
      ? {
          opacity: 0.16 + mobileSwipePreview.intensity * 0.44,
          background:
            mobileSwipePreview.direction === 'right'
              ? 'radial-gradient(circle at 50% 20%, rgba(128, 255, 165, 0.56), rgba(128, 255, 165, 0.08) 42%, transparent 72%), linear-gradient(180deg, rgba(83, 214, 110, 0.28), rgba(83, 214, 110, 0.04))'
              : 'radial-gradient(circle at 50% 20%, rgba(255, 126, 126, 0.58), rgba(255, 126, 126, 0.09) 42%, transparent 72%), linear-gradient(180deg, rgba(224, 82, 82, 0.28), rgba(224, 82, 82, 0.04))'
        }
      : {
          opacity: 0,
          background: 'transparent'
        };

  if (isMobile) {
    return (
      <div className="app-shell mobile-app-shell">
        <div className="mobile-swipe-overlay" style={mobileSwipeTintStyle} />
        <div className="ambient ambient-left" />
        <div className="ambient ambient-right" />

        <div className="mobile-shell">
          <main className="mobile-stage">
            {mobileTab === 'home' ? (
              <section className="panel mobile-home-panel">
                <div className="mobile-home-copy">
                  <p className="eyebrow">Swipe-Novel MVP</p>
                  <h1>Swipe. Read. Steer.</h1>
                  <p className="hero-text">
                    手机端改成单屏 Tab 视图：底部切换卡池、试读和聊天，不再把所有模块一股脑往下铺。
                  </p>
                </div>
                <div className="mobile-metrics">
                  <div className="metric-card">
                    <span>Selected</span>
                    <strong>{likedCards.length}</strong>
                  </div>
                  <div className="metric-card">
                    <span>Active</span>
                    <strong>{session ? `V${session.revision}` : pendingCard ? 'Drafting' : 'Idle'}</strong>
                  </div>
                </div>
                <div className="mobile-home-cards">
                  <div className="empty-card">
                    <h3>Swipe</h3>
                    <p>先在卡池里筛 premise，再解锁试读。</p>
                  </div>
                  <div className="empty-card">
                    <h3>Read</h3>
                    <p>命中后直接进入 chapter 1 试读和动作按钮。</p>
                  </div>
                  <div className="empty-card">
                    <h3>Steer</h3>
                    <p>通过聊天实时改人物、节奏、边界和复仇线。</p>
                  </div>
                </div>
              </section>
            ) : mobileTab === 'discover' ? (
              <PlotDeck
                cards={seedPlotCards}
                currentIndex={currentIndex}
                disabled={Boolean(busyLabel)}
                likedCount={likedCards.length}
                passedCount={passedCards.length}
                selectedCardId={session?.card.id ?? pendingCard?.id ?? null}
                onLike={handleLike}
                onPass={handlePass}
                onReset={handleResetDeck}
                onSwipePreviewChange={setMobileSwipePreview}
              />
            ) : mobileTab === 'read' ? (
              <ReadingStoryColumn
                activeCard={activeCard}
                session={session}
                busyLabel={busyLabel}
                onContinue={handleContinue}
                onRegenerate={handleRegenerate}
                compact
              />
            ) : (
              <ReadingChatColumn
                session={session}
                messages={messages}
                busyLabel={busyLabel}
                onSend={pushPrompt}
                compact
              />
            )}
          </main>

          <nav className="mobile-tabs" aria-label="mobile sections">
            {mobileTabs.map((tab) => (
              <button
                key={tab.id}
                className={`mobile-tab ${mobileTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setMobileTab(tab.id)}
              >
                <span>{tab.label}</span>
                <strong>{tab.hint}</strong>
              </button>
            ))}
          </nav>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
        <div className="ambient ambient-left" />
        <div className="ambient ambient-right" />

      <header className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Swipe-Novel MVP</p>
          <h1>Swipe premise. Unlock chapter 1. Steer the story in chat.</h1>
          <p className="hero-text">
            一个面向互动小说的 discovery + generation loop：先用高钩子卡片筛选用户兴趣，再把命中的 premise
            立即扩成试读，并允许用户用 agent 式对话持续改写走向。
          </p>
        </div>

        <div className="hero-metrics">
          <div className="metric-card">
            <span>Seed Cards</span>
            <strong>{seedPlotCards.length}</strong>
          </div>
          <div className="metric-card">
            <span>Selected</span>
            <strong>{likedCards.length}</strong>
          </div>
          <div className="metric-card">
            <span>Active Story</span>
            <strong>{session ? `V${session.revision}` : pendingCard ? 'Drafting' : 'Idle'}</strong>
          </div>
        </div>
      </header>

      <main className="dashboard">
        <PlotDeck
          cards={seedPlotCards}
          currentIndex={currentIndex}
          disabled={Boolean(busyLabel)}
          likedCount={likedCards.length}
          passedCount={passedCards.length}
          selectedCardId={session?.card.id ?? pendingCard?.id ?? null}
          onLike={handleLike}
          onPass={handlePass}
          onReset={handleResetDeck}
        />

        <ReadingWorkspace
          activeCard={activeCard}
          session={session}
          messages={messages}
          busyLabel={busyLabel}
          onSend={pushPrompt}
          onContinue={handleContinue}
          onRegenerate={handleRegenerate}
        />
      </main>

      <footer className="footer-bar">
        <div>
          <span className="footer-label">Recently Picked</span>
          <strong>{likedCards[0]?.title ?? '还没有选中的卡牌'}</strong>
        </div>
        <div>
          <span className="footer-label">Recently Passed</span>
          <strong>{passedCards[0]?.title ?? '还没有跳过的卡牌'}</strong>
        </div>
        <div>
          <span className="footer-label">Architecture</span>
          <strong>Mockable story engine + structured preference memory</strong>
        </div>
      </footer>
    </div>
  );
}
