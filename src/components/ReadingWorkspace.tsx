import { useState } from 'react';
import type { PlotCard, StoryMemory, StorySession } from '../lib/story-engine';

export interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  content: string;
}

interface ReadingWorkspaceProps {
  activeCard: PlotCard | null;
  session: StorySession | null;
  messages: ChatMessage[];
  busyLabel: string | null;
  onSend: (prompt: string) => void;
  onContinue: () => void;
  onRegenerate: () => void;
}

export interface ReadingStoryColumnProps {
  activeCard: PlotCard | null;
  session: StorySession | null;
  busyLabel: string | null;
  onContinue: () => void;
  onRegenerate: () => void;
  compact?: boolean;
}

export interface ReadingChatColumnProps {
  session: StorySession | null;
  messages: ChatMessage[];
  busyLabel: string | null;
  onSend: (prompt: string) => void;
  compact?: boolean;
}

const quickPrompts = [
  '让男主更有占有欲，但别真的越界',
  '女主更聪明更冷，别太快心软',
  '加一点复仇动机，感情线推进快一点',
  '减少毒感，多一点情绪拉扯'
];

function metricRows(memory: StoryMemory) {
  return [
    ['关系强度', memory.relationshipIntensity],
    ['危险边界', memory.toxicityBoundary],
    ['女主主动权', memory.femaleLeadAgency],
    ['复仇动机', memory.revengeLevel],
    ['恋爱推进', memory.romancePacing],
    ['情绪克制', memory.emotionalReserve]
  ] as const;
}

function StoryEmptyState({ compact }: { compact: boolean }) {
  if (compact) {
    return (
      <section className="panel workspace-panel mobile-panel">
        <div className="workspace-empty-hero">
          <p className="eyebrow">Story Studio</p>
          <h2>右滑一个 premise</h2>
          <p>先锁定高钩子卡片，再生成 chapter 1 试读。</p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel workspace-panel empty-workspace">
      <div className="workspace-empty-hero">
        <p className="eyebrow">Story Studio</p>
        <h2>右滑任意 premise，立刻生成试读</h2>
        <p>
          这个 MVP 演示的不是通用写作工具，而是一个“先刷 premise，再把命中的 premise
          用聊天继续塑形”的互动小说产品。
        </p>
      </div>
      <div className="empty-grid">
        <div className="empty-card">
          <h3>1. Swipe</h3>
          <p>浏览高钩子 plot card，只看标题、hook 和 3 个 tag，像刷短内容一样快速筛选。</p>
        </div>
        <div className="empty-card">
          <h3>2. Read</h3>
          <p>右滑后立即生成 chapter 1 trial，把 premise 迅速转成可读体验，而不是停在概要层。</p>
        </div>
        <div className="empty-card">
          <h3>3. Steer</h3>
          <p>通过聊天修改人物、节奏、边界和复仇线，系统会重写试读并更新后续走向。</p>
        </div>
      </div>
    </section>
  );
}

export function ReadingStoryColumn({
  activeCard,
  session,
  busyLabel,
  onContinue,
  onRegenerate,
  compact = false
}: ReadingStoryColumnProps) {
  if (!activeCard && !session) {
    return <StoryEmptyState compact={compact} />;
  }

  return (
    <section className={`panel workspace-panel ${compact ? 'mobile-panel' : ''}`}>
      <div className="workspace-header">
        <div>
          <p className="eyebrow">Story Studio</p>
          <h2>{activeCard?.title ?? session?.card.title}</h2>
          <p className="workspace-hook">{activeCard?.hook ?? session?.card.hook}</p>
        </div>
        {busyLabel ? <div className="busy-pill">{busyLabel}</div> : null}
      </div>

      <div className="reading-column reading-column-standalone">
        <section className="story-summary">
          <div className="summary-card">
            <span>Premise</span>
            <strong>{activeCard?.genre ?? session?.card.genre}</strong>
          </div>
          <div className="summary-card">
            <span>Relationship</span>
            <strong>{activeCard?.relationship ?? session?.card.relationship}</strong>
          </div>
          <div className="summary-card">
            <span>Expansion</span>
            <strong>{activeCard?.expansionDirection ?? session?.card.expansionDirection}</strong>
          </div>
        </section>

        <article className={`chapter-card ${busyLabel && !session ? 'is-loading' : ''}`}>
          {session ? (
            <>
              <div className="chapter-topline">
                <div>
                  <span className="eyebrow">Reading View</span>
                  <h3>{session.chapter.title}</h3>
                </div>
                <span className="revision-badge">{session.chapter.revisionLabel}</span>
              </div>
              <p className="chapter-subtitle">{session.chapter.subtitle}</p>
              <div className="pulse-row">
                {session.chapter.scenePulse.map((item) => (
                  <span key={item} className="pulse-chip">
                    {item}
                  </span>
                ))}
              </div>
              <div className="chapter-body">
                {session.chapter.paragraphs.map((paragraph, index) => (
                  <p key={`${session.revision}-${index}`}>{paragraph}</p>
                ))}
              </div>
              <div className="outline-box">
                {session.chapter.outline.map((item) => (
                  <div key={item} className="outline-line">
                    {item}
                  </div>
                ))}
              </div>
              <div className="next-beat">
                <h4>下一段走向</h4>
                <p>{session.nextBeat}</p>
              </div>
            </>
          ) : (
            <div className="loading-copy">
              <div className="loading-line wide" />
              <div className="loading-line medium" />
              <div className="loading-line wide" />
              <div className="loading-line short" />
            </div>
          )}
        </article>

        <section className="controls-card">
          <div>
            <p className="eyebrow">Actions</p>
            <h3>快速验证这个故事能不能追</h3>
          </div>
          <div className="control-row">
            <button
              className="secondary-button"
              disabled={!session || Boolean(busyLabel)}
              onClick={onRegenerate}
            >
              重写试读
            </button>
            <button
              className="primary-button"
              disabled={!session || Boolean(busyLabel)}
              onClick={onContinue}
            >
              继续推进
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}

export function ReadingChatColumn({
  session,
  messages,
  busyLabel,
  onSend,
  compact = false
}: ReadingChatColumnProps) {
  const [draft, setDraft] = useState('');

  const submit = () => {
    const value = draft.trim();
    if (!value) {
      return;
    }
    onSend(value);
    setDraft('');
  };

  return (
    <section className={`panel workspace-panel ${compact ? 'mobile-panel' : ''}`}>
      <div className="chat-column chat-column-standalone">
        <section className="memory-card">
          <div className="memory-header">
            <div>
              <p className="eyebrow">Story Memory</p>
              <h3>偏好信号</h3>
            </div>
          </div>
          {session ? (
            <>
              <div className="metric-list">
                {metricRows(session.memory).map(([label, value]) => (
                  <div key={label} className="metric-item">
                    <div className="metric-topline">
                      <span>{label}</span>
                      <span>{value}</span>
                    </div>
                    <div className="metric-bar">
                      <div style={{ width: `${value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="memory-notes">
                {session.memory.notes.map((note) => (
                  <span key={note} className="memory-chip">
                    {note}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <p className="memory-placeholder">生成中。等试读出来后，这里会显示结构化 story steering 信号。</p>
          )}
        </section>

        <section className="chat-card">
          <div className="chat-header">
            <div>
              <p className="eyebrow">Customization Chat</p>
              <h3>像调 agent 一样改故事</h3>
            </div>
            {busyLabel ? <div className="busy-pill">{busyLabel}</div> : null}
          </div>
          <div className="quick-prompts">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                className="prompt-chip"
                disabled={!session || Boolean(busyLabel)}
                onClick={() => onSend(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
          <div className="chat-thread">
            {messages.length === 0 ? (
              <div className="chat-empty">
                右滑后这里会出现 agent 响应。随后可以继续输入“男主更疯一点”“降毒”“加复仇”等偏好。
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`chat-bubble ${message.role === 'assistant' ? 'assistant' : 'user'}`}
                >
                  <span>{message.role === 'assistant' ? 'Agent' : 'You'}</span>
                  <p>{message.content}</p>
                </div>
              ))
            )}
          </div>
          <div className="chat-composer">
            <textarea
              value={draft}
              placeholder="比如：让男主更占有一点，但降低毒感；女主更冷更聪明；加快恋爱。"
              disabled={!session || Boolean(busyLabel)}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                  submit();
                }
              }}
            />
            <button
              className="primary-button"
              disabled={!session || Boolean(busyLabel) || !draft.trim()}
              onClick={submit}
            >
              发送偏好
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}

export function ReadingWorkspace({
  activeCard,
  session,
  messages,
  busyLabel,
  onSend,
  onContinue,
  onRegenerate
}: ReadingWorkspaceProps) {
  if (!activeCard && !session) {
    return (
      <section className="panel workspace-panel empty-workspace">
        <div className="workspace-empty-hero">
          <p className="eyebrow">Story Studio</p>
          <h2>右滑任意 premise，立刻生成试读</h2>
          <p>
            这个 MVP 演示的不是通用写作工具，而是一个“先刷 premise，再把命中的 premise
            用聊天继续塑形”的互动小说产品。
          </p>
        </div>
        <div className="empty-grid">
          <div className="empty-card">
            <h3>1. Swipe</h3>
            <p>浏览高钩子 plot card，只看标题、hook 和 3 个 tag，像刷短内容一样快速筛选。</p>
          </div>
          <div className="empty-card">
            <h3>2. Read</h3>
            <p>右滑后立即生成 chapter 1 trial，把 premise 迅速转成可读体验，而不是停在概要层。</p>
          </div>
          <div className="empty-card">
            <h3>3. Steer</h3>
            <p>通过聊天修改人物、节奏、边界和复仇线，系统会重写试读并更新后续走向。</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel workspace-panel">
      <div className="workspace-shell">
        <ReadingStoryColumn
          activeCard={activeCard}
          session={session}
          busyLabel={busyLabel}
          onContinue={onContinue}
          onRegenerate={onRegenerate}
        />

        <ReadingChatColumn
          messages={messages}
          session={session}
          busyLabel={busyLabel}
          onSend={onSend}
        />
      </div>
    </section>
  );
}
