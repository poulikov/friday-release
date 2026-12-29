import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import {
  Award,
  Bot,
  Bomb,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Coins,
  Crosshair,
  Flame,
  Footprints,
  Gauge,
  Hammer,
  HelpCircle,
  Infinity as InfinityIcon,
  Keyboard,
  Lock,
  Magnet,
  Pause,
  Play,
  RotateCcw,
  Rocket,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { getGame, startGame, stopGame } from '@/game/boot';
import type { HudChoiceCard, HudSnapshot, ScreenState } from '@/game/game';
import { WEAPONS, weaponUnlockProgress, type WeaponId, type WeaponSpec } from '@/game/career';
import { DIFFICULTIES, type DifficultyId, type UpgradeSpec } from '@/game/config';
import { type GradeId } from '@/game/grades';
import { type RoleId } from '@/game/roles';
import { getDealById, prodCreditPaybackWave, type DealId } from '@/game/deals';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function UpgradeIcon({ name }: { name: string }) {
  switch (name) {
    case 'keys':
      return <Keyboard size={30} strokeWidth={2.2} />;
    case 'zap':
      return <Zap size={30} strokeWidth={2.2} />;
    case 'hammer':
      return <Hammer size={30} strokeWidth={2.2} />;
    case 'coffee':
      return <Coffee size={30} strokeWidth={2.2} />;
    case 'bot':
      return <Bot size={30} strokeWidth={2.2} />;
    case 'snow':
      return <Snowflake size={30} strokeWidth={2.2} />;
    case 'rocket':
      return <Rocket size={30} strokeWidth={2.2} />;
    case 'magnet':
      return <Magnet size={30} strokeWidth={2.2} />;
    case 'wind':
      return <Wind size={30} strokeWidth={2.2} />;
    case 'shield':
      return <Shield size={30} strokeWidth={2.2} />;
    case 'boot':
      return <Footprints size={30} strokeWidth={2.2} />;
    default:
      return (
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
          <path d="M7 20c0-4 3-7 8-7h1c0-4 2-7 6-7 3 0 5 2 5 5l3 2-3 2c-1 5-4 10-11 10-6 0-9-2-9-5Z" fill="currentColor" />
          <circle cx="22" cy="11" r="1.6" fill="#0b1524" />
        </svg>
      );
  }
}

function WeaponGlyph({ id, size = 24 }: { id: WeaponId; size?: number }) {
  switch (id) {
    case 'macro':
      return <Keyboard size={size} />;
    case 'laser':
      return <Crosshair size={size} />;
    case 'plasma':
      return <Flame size={size} />;
    case 'void':
      return <Bomb size={size} />;
    case 'rail':
      return <Zap size={size} />;
  }
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true',
  );
}

function trapTabKey(e: ReactKeyboardEvent<HTMLElement>, root: HTMLElement | null): void {
  if (e.key !== 'Tab' || !root) return;
  const items = focusableIn(root);
  if (items.length === 0) {
    e.preventDefault();
    root.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (e.shiftKey && (active === first || active === root)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

function useDialogFocus(open: boolean, dialogRef: RefObject<HTMLElement | null>, restoreRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    restoreRef.current = previouslyFocused;
    const dialog = dialogRef.current;
    const initial = dialog ? (focusableIn(dialog)[0] ?? dialog) : null;
    initial?.focus();
    return () => {
      const restore = restoreRef.current;
      restoreRef.current = null;
      if (restore && document.contains(restore)) restore.focus();
    };
  }, [open, dialogRef, restoreRef]);
}

function statCards(snap: HudSnapshot) {
  return [
    { label: 'Счёт', value: snap.score.toLocaleString('ru-RU'), accent: 'lime' },
    { label: 'Волна', value: String(snap.wave), accent: 'cyan' },
    { label: 'Багов закрыто', value: String(snap.stats.kills), accent: 'orange' },
    { label: 'Макс. комбо', value: String(snap.stats.maxCombo), accent: 'coral' },
  ];
}

function takenDealViews(ids: DealId[]) {
  return ids.map((id) => getDealById(id)).filter((deal): deal is NonNullable<typeof deal> => !!deal);
}

function creditPaybackState(snap: HudSnapshot): { wave: number; active: boolean } | null {
  const debt = snap.debts.find((item) => item.id === 'prodCredit');
  if (!debt || debt.paybackWave <= 0) return null;
  if (snap.wave > debt.paybackWave) return null;
  return { wave: debt.paybackWave, active: snap.wave === debt.paybackWave };
}

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showArsenal, setShowArsenal] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [bootNonce, setBootNonce] = useState(0);
  const [isTouch, setIsTouch] = useState(() => window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 820);
  const [joyVec, setJoyVec] = useState({ x: 0, y: 0, active: false });
  const joyPointer = useRef<number | null>(null);
  const joyBaseRef = useRef<HTMLDivElement>(null);
  const pausedByHelp = useRef(false);
  const pausedByArsenal = useRef(false);
  const helpDialogRef = useRef<HTMLElement>(null);
  const arsenalDialogRef = useRef<HTMLElement>(null);
  const helpRestoreRef = useRef<HTMLElement | null>(null);
  const arsenalRestoreRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      startGame(canvas, overlayRef.current);
      setWebglError(false);
    } catch {
      setWebglError(true);
      return;
    }
    const g = getGame();
    const unsub = g?.subscribe((s) => setSnap(s)) ?? (() => {});
    if (g) setSnap(g.snapshot());

    const mq = window.matchMedia('(pointer: coarse)');
    const onMedia = () => setIsTouch(mq.matches || window.innerWidth <= 820);
    mq.addEventListener('change', onMedia);
    window.addEventListener('resize', onMedia);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM' && !e.repeat) getGame()?.toggleMute();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      unsub();
      mq.removeEventListener('change', onMedia);
      window.removeEventListener('resize', onMedia);
      window.removeEventListener('keydown', onKey);
      stopGame();
    };
  }, [bootNonce]);

  useEffect(() => {
    if (!showHelp && !showArsenal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (showArsenal) closeArsenal();
      else if (showHelp) closeHelp();
    };
    window.addEventListener('keydown', onKey, { capture: true });
    return () => window.removeEventListener('keydown', onKey, { capture: true });
  });

  useDialogFocus(showHelp, helpDialogRef, helpRestoreRef);
  useDialogFocus(showArsenal, arsenalDialogRef, arsenalRestoreRef);

  const openHelp = () => {
    const g = getGame();
    if (!g) return;
    if (g.state === 'playing') {
      g.togglePause();
      pausedByHelp.current = true;
    } else {
      pausedByHelp.current = false;
    }
    g.setInputBlocked(true);
    setShowHelp(true);
  };

  const closeHelp = () => {
    setShowHelp(false);
    const g = getGame();
    g?.setInputBlocked(false);
    if (pausedByHelp.current) {
      pausedByHelp.current = false;
      g?.resumeRun();
    }
  };

  const openArsenal = () => {
    const g = getGame();
    if (!g) return;
    if (g.state === 'playing') {
      g.togglePause();
      pausedByArsenal.current = true;
    } else {
      pausedByArsenal.current = false;
    }
    g.setInputBlocked(true);
    setConfirmReset(false);
    setShowArsenal(true);
  };

  const closeArsenal = () => {
    setShowArsenal(false);
    setConfirmReset(false);
    const g = getGame();
    g?.setInputBlocked(false);
    if (pausedByArsenal.current) {
      pausedByArsenal.current = false;
      g?.resumeRun();
    }
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.33;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setJoyVec({ x: dx, y: dy, active: true });
    getGame()?.setJoystick(dx / maxR, -dy / maxR, true);
  };

  const onJoyDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    joyPointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId) return;
    updateJoystick(e.clientX, e.clientY);
  };

  const onJoyUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId) return;
    joyPointer.current = null;
    setJoyVec({ x: 0, y: 0, active: false });
    getGame()?.setJoystick(0, 0, false);
  };

  const state: ScreenState = snap?.state ?? 'title';
  const inRun = state === 'playing' || state === 'paused' || state === 'upgrade';
  const hpPct = snap ? Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100)) : 100;
  const hotfixReady = (snap?.hotfix ?? 0) >= 100;
  const dashReady = (snap?.dashPct ?? 0) <= 0.001;
  const career = snap?.career;
  const takenDeals = snap ? takenDealViews(snap.takenDeals) : [];
  const payback = snap ? creditPaybackState(snap) : null;
  const rerollDeficit = snap ? Math.max(0, snap.rerollCost - snap.tokenWallet) : 0;

  return (
    <div id="game-root" className={state === 'playing' ? 'is-playing' : ''}>
      <canvas key={bootNonce} id="game-canvas" ref={canvasRef} aria-label="Игровое поле — серверная арена" />
      <canvas id="fx-canvas" ref={overlayRef} aria-hidden="true" />

      {state === 'playing' && hpPct <= 30 && <div className="low-hp-vignette" aria-hidden="true" />}

      {webglError && (
        <div className="screen-layer modal-backdrop">
          <section className="modal-card">
            <div className="modal-tag coral-tag">WEBGL НЕДОСТУПЕН</div>
            <h2>НУЖЕН 3D-РЕНДЕР</h2>
            <p className="modal-sub">Браузер не смог создать WebGL-контекст. Включи аппаратное ускорение в настройках браузера или открой игру в другом браузере.</p>
            <button type="button" className="cta-primary compact" onClick={() => setBootNonce((n) => n + 1)}>Попробовать снова</button>
          </section>
        </div>
      )}

      {state === 'title' && (
        <div className="utility-bar">
          <button className="icon-btn" type="button" onClick={() => getGame()?.setQuality(snap?.quality === 'high' ? 'low' : 'high')} title="Переключить качество графики" aria-label="Качество графики">
            <Gauge size={20} />
            <span className="utility-label">{snap?.quality === 'low' ? 'Эко' : 'HD'}</span>
          </button>
          <button className="icon-btn" type="button" onClick={() => getGame()?.toggleMute()} title="Звук (M)" aria-label={snap?.muted ? 'Включить звук' : 'Выключить звук'}>
            {snap?.muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
        </div>
      )}

      {/* Title screen */}
      {state === 'title' && snap && (
        <div className="screen-layer title-layer">
          <section className="title-panel">
            <div className="terminal-pill">
              <Terminal size={15} />
              <span>$ git push origin friday-23-59</span>
              <span className="cursor-blink">▊</span>
            </div>
            <h1 className="game-logo">
              РЕЛИЗ
              <span>В ПЯТНИЦУ</span>
            </h1>
            <p className="title-lead">
              Ты — девопс-бот на ночном деплое. Закидывай баги клавишами, прокачивай арсенал и переживи{' '}
              <strong>20 волн</strong> до босса Техдолга.
            </p>

            <div className="difficulty-block">
              <div className="micro-label">УРОВЕНЬ БОЛИ</div>
              <div className="difficulty-options" role="group" aria-label="Сложность">
                {(Object.keys(DIFFICULTIES) as DifficultyId[]).map((id) => {
                  const d = DIFFICULTIES[id];
                  const active = snap.difficulty === id;
                  return (
                    <button key={id} type="button" className={`diff-btn ${active ? 'active' : ''}`} onClick={() => getGame()?.setDifficulty(id)}>
                      <strong>{d.label}</strong>
                      <small>{d.tagline}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grade-block" data-grade-select="true">
              <div className="micro-label">ГРЕЙД ИНЦИДЕНТА</div>
              <div className="grade-options" role="group" aria-label="Грейд инцидента">
                {snap.grades.map((grade) => {
                  const locked = !grade.unlocked;
                  return (
                    <button
                      key={grade.id}
                      type="button"
                      className={`grade-btn ${grade.selected ? 'active' : ''} ${locked ? 'locked' : ''}`}
                      data-grade-id={grade.id}
                      data-grade-locked={locked ? 'true' : 'false'}
                      disabled={locked}
                      onClick={() => getGame()?.setGrade(grade.id as GradeId)}
                      title={locked ? grade.unlockHint : grade.rule}
                    >
                      <strong>{grade.sev}</strong>
                      <small className="grade-name">{grade.name}</small>
                      <small className="grade-hint">{locked ? grade.unlockHint : grade.rule}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="role-block" data-role-select="true">
              <div className="micro-label">РОЛЬ ИНЖЕНЕРА</div>
              <div className="role-options" role="group" aria-label="Роль инженера">
                {snap.roles.map((role) => {
                  const locked = !role.unlocked;
                  return (
                    <button
                      key={role.id}
                      type="button"
                      className={`role-btn ${role.selected ? 'active' : ''} ${locked ? 'locked' : ''}`}
                      data-role-id={role.id}
                      data-role-locked={locked ? 'true' : 'false'}
                      disabled={locked}
                      onClick={() => getGame()?.setRole(role.id as RoleId)}
                      title={locked ? role.unlockHint : `${role.perk}. ${role.tradeoff}`}
                    >
                      <strong>{role.name}</strong>
                      <small className="role-perk">{locked ? role.unlockHint : role.perk}</small>
                      <small className="role-tradeoff">{locked ? 'Закрыто' : role.tradeoff}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <button className="cta-primary" type="button" data-game-start="" onClick={() => getGame()?.startRun()}>
              <Play size={24} fill="currentColor" />
              <span>ВЫКАТИТЬ НА ПРОД</span>
              {!isTouch && <kbd>SPACE</kbd>}
            </button>

            <button className="career-cta" type="button" onClick={openArsenal}>
              <div className="career-cta-left">
                <Award size={22} />
                <div>
                  <strong>Ур. {snap.career.level} · {snap.career.rank}</strong>
                  <div className="career-mini-bar"><div style={{ width: `${snap.career.xpPct}%` }} /></div>
                </div>
              </div>
              <div className="career-cta-right">
                <span>{snap.career.unlockedWeapons.length}/5 оружия</span>
                <small>Арсенал и заслуги →</small>
              </div>
            </button>

            <div className="title-meta">
              <div className="record-chip">
                <Trophy size={16} />
                <span>Рекорд: <strong>{snap.bestScore.toLocaleString('ru-RU')}</strong></span>
              </div>
              <div className="record-chip">
                <Flame size={16} />
                <span>Макс. волна: <strong>{Math.max(snap.bestWave, snap.career.bestWaveEver)}</strong></span>
              </div>
            </div>

            <div className="controls-strip">
              {isTouch ? (
                <><span><strong>Джойстик</strong> слева</span><span><strong>Рывок</strong> и <strong>Хотфикс</strong> справа</span><span>Стреляет сам</span></>
              ) : (
                <><span><kbd>WASD</kbd> движение</span><span><kbd>SPACE</kbd> рывок</span><span><kbd>E</kbd> хотфикс</span><span><kbd>1–5</kbd> оружие</span></>
              )}
            </div>
          </section>

          <div className="title-status-card" aria-hidden="true">
            <div className="status-row"><span className="pulse-dot" /> PROD CLUSTER · STATUS: ПОКА ЖИВ</div>
            <div className="status-mono">career xp {snap.career.totalXp} · ошибки 404 · баги в пути</div>
          </div>
        </div>
      )}

      {/* HUD */}
      {inRun && snap && (
        <>
          <div className="hud-top">
            <div className="hud-vitals">
              <div className="bar-block">
                <div className="bar-label"><span>СТАБИЛЬНОСТЬ</span><strong>{snap.hp}/{snap.maxHp}</strong></div>
                <div className="meter hp-meter"><div className="meter-fill" style={{ width: `${hpPct}%` }} /></div>
              </div>
              <button
                type="button"
                className={`bar-block hotfix-btn ${hotfixReady ? 'ready' : ''}`}
                onClick={() => getGame()?.triggerHotfix()}
                title="Активировать хотфикс (E)"
              >
                <div className="bar-label"><span><Zap size={12} /> ХОТФИКС</span><strong>{hotfixReady ? (isTouch ? 'ЖМИ!' : 'E · ГОТОВ') : `${Math.floor(snap.hotfix)}%`}</strong></div>
                <div className="meter hotfix-meter"><div className="meter-fill" style={{ width: `${snap.hotfix}%` }} /></div>
              </button>
            </div>

            <div className="hud-wave">
              <div className="wave-pill">
                <strong>
                  {snap.endless
                    ? `${snap.loopLabel} · ВОЛНА ${snap.wave} · ∞`
                    : `ВОЛНА ${snap.wave}${snap.wave <= snap.victoryWave ? `/${snap.victoryWave}` : ''}`}
                </strong>
                <span className="wave-title-text">{snap.waveTitle}</span>
              </div>
              <div className="hud-stage" data-hud-stage="true">
                <span data-hud-stage-label="true">{snap.stageHudLabel}</span>
                {snap.gateEffectLabel && (
                  <em
                    className={`hud-gate-effect ${snap.activeGateEffect === 'urgentPatch' ? 'urgent' : 'coffee'}`}
                    data-hud-gate-effect="true"
                  >
                    {snap.gateEffectLabel}
                  </em>
                )}
              </div>
              {!snap.bossActive && (
                <div className="wave-progress-track" title={`Закрыто ${snap.killsInWave} из ${snap.waveQuota}`}>
                  <div style={{ width: `${snap.waveProgress * 100}%` }} />
                </div>
              )}
            </div>

            <div className="hud-score-block">
              <div className="score-kicker">Счёт</div>
              <div className="score-number">{snap.score.toLocaleString('ru-RU')}</div>
              <div className="score-sub">рекорд {snap.bestScore.toLocaleString('ru-RU')}</div>
              <div className="hud-token-wallet" data-hud-tokens="true" title="Кошелёк токенов забега">
                <Coins size={13} />
                <span>Токены</span>
                <strong>{snap.tokenWallet}</strong>
              </div>
              <div className="hud-icon-row">
                <button className="icon-btn" type="button" onClick={() => getGame()?.toggleMute()} title="Звук (M)" aria-label={snap.muted ? 'Включить звук' : 'Выключить звук'}>
                  {snap.muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
                </button>
                <button className="icon-btn" type="button" onClick={openHelp} title="Как играть" aria-label="Справка">
                  <HelpCircle size={19} />
                </button>
                <button className="icon-btn pause-btn" type="button" onClick={() => getGame()?.togglePause()} title="Пауза (Esc)" aria-label="Пауза">
                  <Pause size={19} />
                </button>
              </div>
              {snap.combo >= 3 && (
                <div className="combo-badge">
                  <strong>×{snap.comboMult}</strong>
                  <div>
                    <span>{snap.combo} подряд</span>
                    <div className="combo-track"><div style={{ width: `${snap.comboPct * 100}%` }} /></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {snap.bossActive && (
            <div
              className={`boss-bar-wrap${snap.bossInvulnerable ? ' is-invuln' : ''}${snap.bossPhaseFlash ? ' is-flash' : ''}${snap.bossFinisher ? ' is-finisher' : ''}`}
              data-boss-bar="true"
              data-boss-phase={snap.bossPhase}
              data-boss-invuln={snap.bossInvulnerable ? 'true' : 'false'}
              data-boss-finisher={snap.bossFinisher ? 'true' : 'false'}
              data-boss-flash={snap.bossPhaseFlash ? 'true' : 'false'}
            >
              <div className="boss-bar-label">
                <span>{snap.bossName}</span>
                <span data-boss-phase-label="true">Фаза {Math.max(1, snap.bossPhase)}/3</span>
              </div>
              <div className="boss-bar-meta">
                <span data-boss-hp-pct="true">{Math.round(snap.bossHpPct * 100)}%</span>
                {snap.bossInvulnLabel && (
                  <strong data-boss-invuln-label="true">{snap.bossInvulnLabel}</strong>
                )}
              </div>
              <div className="meter boss-meter">
                <div className="meter-fill" style={{ width: `${snap.bossHpPct * 100}%` }} />
                <i className="boss-phase-tick" style={{ left: '66%' }} data-boss-tick="66" />
                <i className="boss-phase-tick" style={{ left: '33%' }} data-boss-tick="33" />
              </div>
            </div>
          )}

          {snap.bossLine && (state === 'playing' || state === 'paused') && (
            <div className="boss-line" data-boss-line="true">{snap.bossLine}</div>
          )}

          {snap.incident && (state === 'playing' || state === 'paused') && (
            <div
              className={`incident-hud type-${snap.incident.type}`}
              data-incident-hud="true"
              data-incident-type={snap.incident.type}
              data-incident-phase={snap.incident.phase}
            >
              <div className="incident-hud-top">
                <strong data-incident-title="true">{snap.incident.title}</strong>
                <span data-incident-progress="true">{snap.incident.progressText}</span>
              </div>
              <div className="incident-hud-reward" data-incident-reward="true">{snap.incident.rewardText}</div>
              <div className="incident-hud-timer" aria-hidden="true">
                <div
                  data-incident-timer="true"
                  data-ratio={snap.incident.timeRatio.toFixed(3)}
                  style={{ width: `${Math.max(0, Math.min(1, snap.incident.timeRatio)) * 100}%` }}
                />
              </div>
            </div>
          )}

          {snap.banner && (state === 'playing' || state === 'paused') && (
            <div
              key={snap.banner.id}
              className={`wave-banner tone-${snap.banner.tone}${snap.incident ? ' below-incident' : ''}${snap.bossActive ? ' below-boss' : ''}${snap.bossFinisher ? ' boss-finisher-banner' : ''}`}
              data-wave-banner="true"
              data-boss-finisher-banner={snap.bossFinisher ? 'true' : 'false'}
            >
              <div className="wave-banner-title">{snap.banner.title}</div>
              <div className="wave-banner-sub">{snap.banner.subtitle}</div>
            </div>
          )}

          {(state === 'playing' || state === 'paused') && (takenDeals.length > 0 || payback) && (
            <div
              className={`hud-deals${snap.incident ? ' below-incident' : ''}${snap.bossActive ? ' below-boss' : ''}`}
              data-hud-deals="true"
            >
              <span className="hud-deals-kicker">Техдолг</span>
              {takenDeals.map((deal) => (
                <span key={deal.id} className="hud-deal-chip" data-hud-deal={deal.id} title={`${deal.benefit}. Цена: ${deal.cost}`}>
                  {deal.name}
                </span>
              ))}
              {payback && (
                <span
                  className={`hud-payback ${payback.active ? 'active' : ''}`}
                  data-hud-payback="true"
                  data-payback-wave={payback.wave}
                  data-payback-active={payback.active ? 'true' : 'false'}
                >
                  {payback.active
                    ? 'Проценты по долгу: сейчас'
                    : `Проценты по долгу: волна ${payback.wave}`}
                </span>
              )}
            </div>
          )}

          {state === 'playing' && !showHelp && !showArsenal && snap.weaponEvolution && !snap.gatePhase && (
            <div
              className={`hud-evolution ${snap.weaponEvolution.unlocked ? 'unlocked' : ''}${snap.incident ? ' below-incident' : ''}${snap.bossActive ? ' below-boss' : ''}`}
              data-evo-hud="true"
              data-evo-unlocked={snap.weaponEvolution.unlocked ? 'true' : 'false'}
              style={{ '--w-color': snap.weaponColor } as CSSProperties}
            >
              <span className="hud-evolution-kicker">
                {snap.weaponEvolution.unlocked ? 'Эволюция открыта' : 'До эволюции'}
              </span>
              <strong>
                {snap.weaponEvolution.unlocked
                  ? snap.weaponEvolution.evolutionName
                  : `${snap.weaponEvolution.upgradeName} · ${snap.weaponEvolution.level} / ${snap.weaponEvolution.maxLevel}`}
              </strong>
            </div>
          )}

          {/* Desktop weapon dock */}
          {!isTouch && inRun && (
            <div className={`weapon-dock ${state === 'playing' ? '' : 'dimmed'}`} aria-label="Быстрая смена оружия">
              {WEAPONS.map((w, idx) => {
                const unlocked = snap.unlockedWeapons.includes(w.id);
                const selected = snap.weaponId === w.id;
                const evolved = snap.unlockedEvolutions.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    className={`weapon-slot ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'} ${evolved ? 'evolved' : ''}`}
                    style={{ '--w-color': w.color } as CSSProperties}
                    onClick={() => getGame()?.equipBySlot(idx)}
                    title={unlocked ? `${w.name} — ${w.tag}${evolved ? ' · эволюция открыта' : ''}` : `Закрыто: ${w.meritLabel}`}
                    data-weapon-slot={w.id}
                    data-evolved={evolved ? 'true' : 'false'}
                  >
                    <kbd>{w.hotkey}</kbd>
                    {evolved && <i className="weapon-evo-badge" aria-hidden="true">✦</i>}
                    {unlocked ? <WeaponGlyph id={w.id} size={18} /> : <Lock size={15} />}
                    <span>{w.shortName}</span>
                  </button>
                );
              })}
            </div>
          )}

          {snap.hint && state === 'playing' && !isTouch && (
            <div className="hint-bar" data-hud-hint="true"><Crosshair size={15} /><span>{snap.hint}</span></div>
          )}

          {/* Touch controls */}
          {isTouch && (state === 'playing' || state === 'paused') && (
            <>
              <div className="mobile-weapon-switch" style={{ '--w-color': snap.weaponColor } as CSSProperties}>
                <button type="button" className="mw-arrow" onClick={() => getGame()?.cycleWeapon(-1)} aria-label="Предыдущее оружие">
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  className={`mw-main ${snap.unlockedEvolutions.includes(snap.weaponId) ? 'evolved' : ''}`}
                  onClick={() => getGame()?.cycleWeapon(1)}
                  title="Нажми, чтобы сменить оружие"
                  data-evolved={snap.unlockedEvolutions.includes(snap.weaponId) ? 'true' : 'false'}
                >
                  {snap.unlockedEvolutions.includes(snap.weaponId) && <i className="weapon-evo-badge" aria-hidden="true">✦</i>}
                  <WeaponGlyph id={snap.weaponId} size={18} />
                  <span>
                    {snap.career.unlockedWeapons.length > 1
                      ? (snap.weaponEvolution?.unlocked ? snap.weaponEvolution.evolutionName : snap.weaponName)
                      : 'Макрос (открывай новое!)'}
                  </span>
                  {state === 'playing' && snap.weaponEvolution && (
                    <small data-evo-progress="true">
                      {snap.weaponEvolution.unlocked
                        ? 'Эволюция открыта'
                        : `${snap.weaponEvolution.level} / ${snap.weaponEvolution.maxLevel}`}
                    </small>
                  )}
                </button>
                <button type="button" className="mw-arrow" onClick={() => getGame()?.cycleWeapon(1)} aria-label="Следующее оружие">
                  <ChevronRight size={20} />
                </button>
                {state === 'playing' && snap.unlockedWeapons.length > 1 && (
                  <div className="mw-evo-pips" data-evo-pips="true" aria-hidden="true">
                    {WEAPONS.filter((w) => snap.unlockedWeapons.includes(w.id)).map((w) => (
                      <span
                        key={w.id}
                        className={`mw-evo-pip ${snap.weaponId === w.id ? 'current' : ''} ${snap.unlockedEvolutions.includes(w.id) ? 'evolved' : ''}`}
                        data-weapon={w.id}
                        data-evolved={snap.unlockedEvolutions.includes(w.id) ? 'true' : 'false'}
                        style={{ '--w-color': w.color } as CSSProperties}
                      />
                    ))}
                  </div>
                )}
              </div>
              <div className="touch-controls">
                <div
                  ref={joyBaseRef}
                  className={`joystick-base ${joyVec.active ? 'active' : ''}`}
                  onPointerDown={onJoyDown}
                  onPointerMove={onJoyMove}
                  onPointerUp={onJoyUp}
                  onPointerCancel={onJoyUp}
                  role="application"
                  aria-label="Виртуальный джойстик движения"
                >
                  <div className="joystick-knob" style={{ transform: `translate(${joyVec.x}px, ${joyVec.y}px)` }} />
                </div>
                <div className="touch-action-buttons">
                  <button type="button" className={`touch-skill dash-skill ${dashReady ? 'ready' : ''}`} onPointerDown={(e) => { e.preventDefault(); getGame()?.triggerDash(); }}>
                    <Wind size={26} />
                    <span>{dashReady ? 'РЫВОК' : `${Math.ceil((snap.dashPct * 2.2) * 10) / 10}`}</span>
                  </button>
                  <button type="button" className={`touch-skill hotfix-skill ${hotfixReady ? 'ready' : ''}`} onPointerDown={(e) => { e.preventDefault(); getGame()?.triggerHotfix(); }}>
                    <Zap size={30} fill={hotfixReady ? 'currentColor' : 'none'} />
                    <span>{hotfixReady ? 'ХОТФИКС!' : `${Math.floor(snap.hotfix)}%`}</span>
                  </button>
                </div>
              </div>
            </>
          )}
          {isTouch && snap.hint && state === 'playing' && (!joyVec.active || snap.gatePhase) && (
            <div className="hint-bar touch-hint" data-hud-hint="true"><span>{snap.hint}</span></div>
          )}
        </>
      )}

      {/* Upgrade selection */}
      {state === 'upgrade' && snap && (
        <div className="screen-layer modal-backdrop upgrade-backdrop">
          <div className="upgrade-header">
            <div className="upgrade-kicker">
              {snap.bonusUpgrade
                ? `БОНУСНЫЙ ВЫБОР · ВОЛНА ${snap.wave}`
                : `ВОЛНА ${snap.wave} ЗАЧИЩЕНА · +ОПЫТ КАРЬЕРЫ НАЧИСЛЕН`}
            </div>
            {snap.bonusUpgrade && (
              <div className="upgrade-bonus-badge" data-bonus-upgrade="true">Бонус за «Упавший сервис»</div>
            )}
            <h2>{snap.bonusUpgrade ? 'Бонусный апгрейд' : 'Выбери апгрейд на прод'}</h2>
            <p>
              {snap.bonusUpgrade
                ? 'Сервис снова в строю — ещё один выбор на этой же волне.'
                : '+14 HP и кофе уже твои.'}{' '}
              {!isTouch && 'Жми 1, 2 или 3 — или ткни в карточку.'}
            </p>
            <div className="threat-forecast" aria-label="Угрозы следующей волны">
              <span className="forecast-label">Волна {snap.wave + 1}:</span>
              {snap.nextWaveThreats.map((t) => (
                <span key={t.text} className={`forecast-chip ${t.fresh ? 'fresh' : ''}`}>{t.fresh ? 'НОВОЕ · ' : ''}{t.text}</span>
              ))}
            </div>
            {snap.nextWaveOpensGates && (
              <div className="forecast-gates" data-forecast-gates="true">После выбора: шлюзы следующего этапа</div>
            )}
          </div>
          <div className="upgrade-cards">
            {(snap.choiceCards?.length
              ? snap.choiceCards
              : snap.upgrades.map((upgrade) => ({ kind: 'upgrade' as const, upgrade }))
            ).map((card: HudChoiceCard, idx) => {
              if (card.kind === 'deal') {
                const paybackWave = card.deal.id === 'prodCredit' ? prodCreditPaybackWave(snap.wave) : null;
                return (
                  <button
                    key={`deal-${card.deal.id}-${idx}`}
                    type="button"
                    className="upgrade-card deal-card"
                    onClick={() => getGame()?.pickUpgrade(idx)}
                    data-deal-id={card.deal.id}
                    data-choice-kind="deal"
                    data-deal-card="true"
                  >
                    <div className="card-top-row">
                      <div className="upgrade-icon deal-icon"><Hammer size={30} strokeWidth={2.2} /></div>
                      {!isTouch && <kbd className="choice-kbd">{idx + 1}</kbd>}
                    </div>
                    <div className="card-lvl deal-badge">Сделка с техдолгом</div>
                    <h3>{card.deal.name}</h3>
                    <div className="deal-benefit" data-deal-benefit="true">
                      <span>Усиление</span>
                      <strong>{card.deal.benefit}</strong>
                    </div>
                    <div className="deal-cost" data-deal-cost="true">
                      <span>Цена</span>
                      <strong>{card.deal.cost}</strong>
                    </div>
                    {paybackWave && (
                      <div className="deal-payback" data-deal-payback="true">
                        Расплата на волне {paybackWave}
                      </div>
                    )}
                  </button>
                );
              }
              const u = card.upgrade;
              const lvl = snap.upgradeLevels[u.key as UpgradeSpec['key']] ?? 0;
              const hint = snap.upgradeHints[idx];
              const towardsEvolution = !!hint?.towardsEvolution;
              const unlocksEvolution = !!hint?.unlocksEvolution;
              return (
                <button
                  key={`${u.key}-${idx}`}
                  type="button"
                  className={`upgrade-card accent-${u.accent}${towardsEvolution ? ' towards-evolution' : ''}${unlocksEvolution ? ' unlocks-evolution' : ''}`}
                  onClick={() => getGame()?.pickUpgrade(idx)}
                  data-upgrade-key={u.key}
                  data-choice-kind="upgrade"
                  data-towards-evolution={towardsEvolution ? 'true' : 'false'}
                  data-unlocks-evolution={unlocksEvolution ? 'true' : 'false'}
                >
                  <div className="card-top-row">
                    <div className="upgrade-icon"><UpgradeIcon name={u.icon} /></div>
                    {!isTouch && <kbd className="choice-kbd">{idx + 1}</kbd>}
                  </div>
                  <div className="card-lvl">УРОВЕНЬ {lvl} → {lvl + 1}</div>
                  <h3>{u.name}</h3>
                  <div className="card-tag">{u.tag}</div>
                  <p>{u.desc}</p>
                  {towardsEvolution && hint && (
                    <div className={`card-evo-hint ${unlocksEvolution ? 'ready' : ''}`} data-evo-hint="true">
                      <strong>
                        {unlocksEvolution
                          ? `Откроет эволюцию: ${hint.evolutionName}`
                          : `К эволюции: ${hint.evolutionName}`}
                      </strong>
                      <span>{hint.level} / {hint.maxLevel}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <div className="upgrade-reroll" data-reroll-panel="true">
            <button
              type="button"
              className={`reroll-btn ${snap.rerollAvailable ? '' : 'deficit'}`}
              disabled={!snap.rerollAvailable}
              onClick={() => getGame()?.rerollUpgrades()}
              data-reroll="true"
              data-reroll-available={snap.rerollAvailable ? 'true' : 'false'}
              aria-label={
                snap.rerollAvailable
                  ? `Перебросить карточки за ${snap.rerollCost} токенов`
                  : `Не хватает ${rerollDeficit} токенов для переброса`
              }
            >
              <RotateCcw size={18} />
              <span>Перебросить</span>
              <strong data-reroll-cost="true">{snap.rerollCost}</strong>
              {!isTouch && <kbd>R</kbd>}
            </button>
            <div className={`reroll-wallet ${snap.rerollAvailable ? '' : 'deficit'}`} data-reroll-wallet="true">
              <Coins size={14} />
              <span>Кошелёк: <strong data-token-wallet="true">{snap.tokenWallet}</strong></span>
              {!snap.rerollAvailable && (
                <em data-reroll-deficit="true">не хватает {rerollDeficit}</em>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pause */}
      {state === 'paused' && !showArsenal && !showHelp && (
        <div className="screen-layer modal-backdrop">
          <section className="modal-card pause-card">
            <div className="modal-tag">PROCESS SUSPENDED</div>
            <h2>ПАУЗА</h2>
            <p className="modal-sub">Серверы на холостом ходу. Баги делают вид, что ничего не трогали.</p>
            {snap && (
              <div className="pause-stage" data-pause-stage="true">
                <div className="pause-stage-title">Этап {snap.stageOrdinal}/4 · {snap.stageName}</div>
                <div className="pause-stage-range" data-pause-stage-range="true">{snap.stageWaveRange}</div>
                <div className="pause-stage-rule" data-pause-stage-rule="true">Правило: {snap.stageRule}</div>
                <div className="pause-stage-gate" data-pause-gate-effect="true">
                  Эффект шлюза: {snap.pauseGateEffect ?? 'нет'}
                </div>
              </div>
            )}
            {snap && (
              <div className="pause-grade" data-pause-grade="true">
                <div className="pause-grade-title">{snap.gradeSev} · {snap.gradeName}</div>
                <div className="pause-grade-rule" data-pause-grade-rule="true">Правило: {snap.gradeRule}</div>
              </div>
            )}
            {snap && (
              <div className="pause-role" data-pause-role="true">
                <div className="pause-role-title">Роль: {snap.roleName}</div>
                <div className="pause-role-perk" data-pause-role-perk="true">Перк: {snap.rolePerk}</div>
                <div className="pause-role-tradeoff" data-pause-role-tradeoff="true">Трейд-офф: {snap.roleTradeoff}</div>
              </div>
            )}
            {takenDeals.length > 0 && (
              <div className="pause-deals" data-pause-deals="true">
                <div className="pause-deals-title">Заключённые сделки</div>
                {takenDeals.map((deal) => (
                  <div key={deal.id} className="pause-deal" data-pause-deal={deal.id}>
                    <strong>{deal.name}</strong>
                    <span className="pause-deal-benefit">Усиление: {deal.benefit}</span>
                    <span className="pause-deal-cost">Цена: {deal.cost}</span>
                    {deal.id === 'prodCredit' && payback && (
                      <span className="pause-deal-payback">
                        {payback.active
                          ? 'Проценты по долгу: сейчас'
                          : `Расплата на волне ${payback.wave}`}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="cta-primary compact" onClick={() => getGame()?.resumeRun()}>
                <Play size={20} fill="currentColor" /> Продолжить {!isTouch && <kbd>ESC</kbd>}
              </button>
              <button type="button" className="cta-secondary" onClick={openArsenal}>
                <Swords size={18} /> Арсенал · {snap?.career.unlockedWeapons.length}/5 оружия
              </button>
              <button type="button" className="cta-secondary" onClick={() => getGame()?.restartRun()}>
                <RotateCcw size={18} /> Начать заново
              </button>
              <div className="two-col-btns">
                <button type="button" className="cta-secondary" onClick={() => getGame()?.toggleMute()}>
                  {snap?.muted ? <VolumeX size={18} /> : <Volume2 size={18} />} {snap?.muted ? 'Звук выкл' : 'Звук вкл'}
                </button>
                <button type="button" className="cta-secondary" onClick={() => getGame()?.setQuality(snap?.quality === 'high' ? 'low' : 'high')}>
                  <Gauge size={18} /> {snap?.quality === 'low' ? 'Эко' : 'Высокое'} качество
                </button>
              </div>
              <button type="button" className="cta-ghost" onClick={() => getGame()?.backToTitle()}>В главное меню</button>
            </div>
          </section>
        </div>
      )}

      {/* Game over */}
      {state === 'gameover' && snap && (
        <div className="screen-layer modal-backdrop gameover-backdrop">
          <section className="modal-card end-card gameover-card">
            {snap.isNewBest && <div className="record-ribbon"><Trophy size={16} /> НОВЫЙ РЕКОРД!</div>}
            <div className="modal-tag coral-tag">FATAL EXCEPTION · UNHANDLED PROMISE</div>
            <h2>ПРОД ЛЁГ</h2>
            <div className="stack-trace"><Terminal size={16} /><span>{snap.crashReason}</span></div>
            <div className="stats-grid">
              {statCards(snap).map((c) => (
                <div key={c.label} className={`stat-tile accent-${c.accent}`}><small>{c.label}</small><strong>{c.value}</strong></div>
              ))}
            </div>
            <div className="career-gains-box">
              <div className="career-gains-top">
                <span>+{snap.runXpEarned} XP опыта карьеры</span>
                <strong>Ур. {snap.career.level} · {snap.career.rank}</strong>
              </div>
              <div className="career-mini-bar big"><div style={{ width: `${snap.career.xpPct}%` }} /></div>
              <div className="career-loop-best" data-best-loop="true">Лучший цикл: <strong>v{snap.career.bestLoop}.0</strong></div>
              {snap.runUnlocks.length > 0 && (
                <div className="unlock-chips">
                  {snap.runUnlocks.map((u) => <span key={u}>{u}</span>)}
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="cta-primary compact" data-game-start="" onClick={() => getGame()?.restartRun()}>
                <RotateCcw size={20} /> ЕЩЁ СМЕНУ {!isTouch && <kbd>SPACE</kbd>}
              </button>
              <button type="button" className="cta-secondary" onClick={openArsenal}>
                <Swords size={18} /> Оружейная и заслуги ({snap.career.unlockedWeapons.length}/5)
              </button>
              <button type="button" className="cta-ghost" onClick={() => getGame()?.backToTitle()}>В главное меню</button>
            </div>
          </section>
        </div>
      )}

      {/* Victory */}
      {state === 'victory' && snap && (
        <div className="screen-layer modal-backdrop victory-backdrop">
          <section className="modal-card end-card victory-card">
            {snap.isNewBest && <div className="record-ribbon"><Trophy size={16} /> НОВЫЙ РЕКОРД!</div>}
            <div className="modal-tag lime-tag">BUILD PASSED · {snap.victoryWave}/{snap.victoryWave} ВОЛН ПРОЙДЕНО</div>
            <h2>ПРОД ЖИВ!</h2>
            <p className="modal-sub">Ты пережил пятничный релиз, победил Легаси и заслужил выходные. Или бесконечный хардкор.</p>
            {snap.victoryRoleUnlocks.length > 0 && (
              <div className="victory-role-unlock" data-victory-role-unlock="true">
                {snap.victoryRoleUnlocks.map((role) => (
                  <div key={role.id} className="victory-role-unlock-item" data-victory-role-id={role.id}>
                    <strong>Открыта роль: {role.name}</strong>
                    <span>{role.perk}. {role.tradeoff}</span>
                  </div>
                ))}
              </div>
            )}
            {snap.victoryGoal && (
              <div className={`victory-goal victory-goal-${snap.victoryGoal.kind}`} data-victory-goal="true">
                <strong>{snap.victoryGoal.title}</strong>
                <span>{snap.victoryGoal.detail}</span>
              </div>
            )}
            <div className="stats-grid">
              {statCards(snap).map((c) => (
                <div key={c.label} className={`stat-tile accent-${c.accent}`}><small>{c.label}</small><strong>{c.value}</strong></div>
              ))}
            </div>
            <div className="career-gains-box">
              <div className="career-gains-top">
                <span>+{snap.runXpEarned} XP опыта карьеры</span>
                <strong>Ур. {snap.career.level} · {snap.career.rank}</strong>
              </div>
              <div className="career-mini-bar big"><div style={{ width: `${snap.career.xpPct}%` }} /></div>
              <div className="career-loop-best" data-best-loop="true">Лучший цикл: <strong>v{snap.career.bestLoop}.0</strong></div>
              {snap.runUnlocks.length > 0 && (
                <div className="unlock-chips">
                  {snap.runUnlocks.map((u) => <span key={u}>{u}</span>)}
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button type="button" className="cta-primary compact" onClick={() => getGame()?.continueEndless()}>
                <InfinityIcon size={22} /> БЕСКОНЕЧНЫЙ РЕЖИМ
              </button>
              <button type="button" className="cta-secondary" onClick={openArsenal}>
                <Swords size={18} /> Оружейная и заслуги ({snap.career.unlockedWeapons.length}/5)
              </button>
              <div className="two-col-btns">
                <button type="button" className="cta-secondary" data-game-start="" onClick={() => getGame()?.restartRun()}><RotateCcw size={18} /> Новая смена</button>
                <button type="button" className="cta-secondary" onClick={() => getGame()?.backToTitle()}>В меню</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Arsenal & Achievements modal */}
      {showArsenal && snap && career && (
        <div className="screen-layer modal-backdrop arsenal-backdrop" onClick={closeArsenal}>
          <section
            ref={arsenalDialogRef}
            className="modal-card arsenal-modal"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => trapTabKey(e, arsenalDialogRef.current)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="arsenal-title"
            tabIndex={-1}
          >
            <div className="arsenal-head">
              <div>
                <div className="modal-tag lime-tag">CAREER PROFILE · ПРОГРЕСС МЕЖДУ СМЕНАМИ</div>
                <h2 id="arsenal-title">Оружейная и заслуги</h2>
              </div>
              <button type="button" className="icon-btn" onClick={closeArsenal} aria-label="Закрыть оружейную">✕</button>
            </div>

            <div className="arsenal-career-card">
              <div className="arsenal-rank-badge">
                <strong>УР. {career.level}</strong>
                <span>{career.rank}</span>
              </div>
              <div className="arsenal-career-body">
                <div className="arsenal-xp-row">
                  <span>Опыт инженера: <strong>{career.xpIntoLevel} / {career.xpNeeded} XP</strong> (всего {career.totalXp})</span>
                  <span className="perk-pill">+{career.damageBonusPct}% урон</span>
                </div>
                <div className="career-mini-bar big"><div style={{ width: `${career.xpPct}%` }} /></div>
                <div className="arsenal-stats-row">
                  <span>Багов за карьеру: <strong>{career.totalKills}</strong></span>
                  <span>Боссов: <strong>{career.bossesKilled}</strong></span>
                  <span>Лучшее комбо: <strong>{career.bestCombo}</strong></span>
                  <span>Медали: <strong>{career.medalsEarned}/{career.medalsTotal}</strong></span>
                  <span data-best-loop="true">Лучший цикл: <strong>v{career.bestLoop}.0</strong></span>
                </div>
              </div>
            </div>

            <div className="arsenal-columns">
              <div className="arsenal-col">
                <div className="arsenal-section-title"><Swords size={18} /> Арсенал ({career.unlockedWeapons.length}/5)</div>
                <p className="arsenal-sub">Получай мощное оружие за конкретные заслуги. Переключайся прямо в бою: разные цели боятся разного оружия.</p>
                {WEAPONS.map((w) => {
                  const unlocked = career.unlockedWeapons.includes(w.id);
                  const selected = career.equippedWeapon === w.id;
                  const prog = weaponUnlockProgress(career, w);
                  return (
                    <div key={w.id} className={`arsenal-weapon-card ${selected ? 'equipped' : ''} ${unlocked ? '' : 'locked'}`} style={{ '--w-color': w.color } as CSSProperties}>
                      <div className="aw-top">
                        <div className="aw-icon">{unlocked ? <WeaponGlyph id={w.id} size={24} /> : <Lock size={20} />}</div>
                        <div className="aw-title">
                          <h3>{w.name}</h3>
                          <span>{w.tag}</span>
                        </div>
                        <kbd className="aw-hotkey">{w.hotkey}</kbd>
                      </div>
                      <div className="aw-bars">
                        <div><small>Урон</small><span className="aw-track"><i style={{ width: `${w.statBars.power}%` }} /></span></div>
                        <div><small>Скоростр.</small><span className="aw-track"><i style={{ width: `${w.statBars.speed}%` }} /></span></div>
                        <div><small>Пробитие</small><span className="aw-track"><i style={{ width: `${w.statBars.pierce}%` }} /></span></div>
                      </div>
                      <p className="aw-desc">{w.desc}</p>
                      <p className="aw-tip">Тактика: {w.tip}</p>
                      {unlocked ? (
                        <button type="button" className={`aw-action ${selected ? 'is-equipped' : ''}`} onClick={() => getGame()?.equipWeapon(w.id)}>
                          {selected ? '✓ Экипировано (в руках бота)' : `Оснастить на смену`}
                        </button>
                      ) : (
                        <div className="aw-merit-box">
                          <div className="aw-merit-text"><Lock size={13} /><span>Заслуга: {w.meritLabel}</span></div>
                          <div className="career-mini-bar"><div style={{ width: `${(prog.current / prog.target) * 100}%` }} /></div>
                          <small>{prog.current} / {prog.target}</small>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="arsenal-col">
                <div className="arsenal-section-title"><Sparkles size={18} /> Медали и награды ({career.medalsEarned}/{career.medalsTotal})</div>
                <p className="arsenal-sub">Каждая заслуга даёт опыт карьеры (+2% постоянного урона за уровень) и открывает новые пушки.</p>
                <div className="merit-list">
                  {career.merits.map((m) => (
                    <div key={m.id} className={`merit-card ${m.earned ? 'earned' : ''}`}>
                      <div className="merit-icon">{m.earned ? <Award size={22} /> : <Trophy size={20} />}</div>
                      <div className="merit-body">
                        <div className="merit-head-row">
                          <strong>{m.title}</strong>
                          <span className="merit-xp">+{m.rewardXp} XP</span>
                        </div>
                        <p>{m.desc}</p>
                        {m.unlockWeaponName && (
                          <div className="merit-unlock-tag"><WeaponGlyph id={m.unlockWeapon!} size={13} /> Открывает «{m.unlockWeaponName}»</div>
                        )}
                        {m.earned ? (
                          <div className="merit-done">✓ Заслуга подтверждена</div>
                        ) : (
                          <div className="merit-progress">
                            <div className="career-mini-bar"><div style={{ width: `${(m.current / m.target) * 100}%` }} /></div>
                            <small>{m.current} / {m.target}</small>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="arsenal-footer">
              <small>Прогресс карьеры и открытое оружие хранятся в этом браузере (localStorage).</small>
              <div className="arsenal-footer-actions">
                <button
                  type="button"
                  className={`cta-ghost reset-career-btn ${confirmReset ? 'confirm' : ''}`}
                  onClick={() => {
                    if (!confirmReset) setConfirmReset(true);
                    else {
                      getGame()?.resetCareerProgress();
                      setConfirmReset(false);
                    }
                  }}
                >
                  {confirmReset ? 'Точно сбросить? Нажми ещё раз' : 'Сбросить прогресс карьеры'}
                </button>
                <button type="button" className="cta-primary compact arsenal-close-cta" onClick={closeArsenal}>Готово, к багам!</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Help modal */}
      {showHelp && (
        <div className="screen-layer modal-backdrop" onClick={closeHelp}>
          <section
            ref={helpDialogRef}
            className="modal-card help-card"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => trapTabKey(e, helpDialogRef.current)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            tabIndex={-1}
          >
            <div className="help-head">
              <h2 id="help-title">КАК НЕ УРОНИТЬ ПРОД</h2>
              <button type="button" className="icon-btn" onClick={closeHelp} aria-label="Закрыть справку">✕</button>
            </div>
            <ul className="help-list">
              <li><Keyboard size={20} /><div><strong>Движение:</strong> WASD / стрелки или левый джойстик. Бот стреляет автоматически по ближайшему багу.</div></li>
              <li><Swords size={20} /><div><strong>5 видов оружия (клавиши 1–5 или кнопки на экране):</strong> открываются за заслуги в карьере и переключаются прямо в бою под ситуацию.</div></li>
              <li><Crosshair size={20} /><div><strong>Прицельный огонь (ПК):</strong> зажми ЛКМ и веди курсор — залп пойдёт точно в него.</div></li>
              <li><Wind size={20} /><div><strong>Рывок (SPACE / SHIFT):</strong> неуязвимость, урон на пути, режет вражеские снаряды и пробивает щиты.</div></li>
              <li><Zap size={20} /><div><strong>Хотфикс (E / ПКМ):</strong> на 100% заряда очищает экран от снарядов, замораживает багов (у замороженных отключается щит!) и сносит их HP.</div></li>
              <li><Shield size={20} /><div><strong>Новые угрозы:</strong> Щитоносцы (волна 4) блокируют удары спереди — заходи сбоку. Руткиты (волна 6) телепортируются на фиолетовый круг. Форк-бомбы (волна 7) взрываются по таймеру — сбей их, чтобы взорвать соседних багов!</div></li>
              <li><Flame size={20} /><div><strong>Перегрев стоек и элиты:</strong> с 3-й волны на полу появляются оранжевые зоны жара (убивают и багов!). С 4-й — золотые элитные баги с ×2.5 HP и щедрыми наградами.</div></li>
              <li><Coffee size={20} /><div><strong>Кофе и карьера:</strong> кофе лечит и заряжает хотфикс. Опыт карьеры копится даже в неудачной смене — каждый уровень даёт постоянный бонус к урону.</div></li>
            </ul>
            <button type="button" className="cta-primary compact" onClick={closeHelp}>Понятно, на прод!</button>
          </section>
        </div>
      )}
    </div>
  );
}