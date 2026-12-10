import { useEffect, useRef, useState } from 'react';
import { initWizardChess } from './wizardChessEngine.js';

export default function App() {
  const initializedRef = useRef(false);
  const studioWrapRef = useRef<HTMLDivElement | null>(null);
  const movesWrapRef = useRef<HTMLDivElement | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [movesOpen, setMovesOpen] = useState(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    initWizardChess();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSheetOpen(false);
        setStudioOpen(false);
        setMovesOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 768) {
        setMobileSheetOpen(false);
      } else {
        setStudioOpen(false);
        setMovesOpen(false);
      }
    };
    const handlePointerDownOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (studioOpen && studioWrapRef.current && !studioWrapRef.current.contains(target)) {
        setStudioOpen(false);
      }
      if (movesOpen && movesWrapRef.current && !movesWrapRef.current.contains(target)) {
        setMovesOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [studioOpen, movesOpen]);

  const handleRestoreUI = () => {
    const win = window as unknown as { wizardChess?: { toggleUI?: (force?: boolean) => void } };
    if (win.wizardChess?.toggleUI) {
      win.wizardChess.toggleUI(false);
    } else {
      document.body.classList.remove('cinematic-ui-hidden');
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) btnHide.textContent = 'Hide UI [H]';
    }
  };

  return (
    <>
      <div id="loading-overlay">
        <div className="loader-title">Wizard Chess</div>
        <div className="loader-bar-wrap">
          <div className="loader-bar" id="loader-bar"></div>
        </div>
        <div id="loader-text">Summoning Sanctum Architecture &amp; Sculpted Pieces...</div>
      </div>

      <div id="canvas-container"></div>

      <button
        type="button"
        className="hud-btn mobile-only-restore-ui"
        id="btn-mobile-show-ui"
        onClick={handleRestoreUI}
        title="Show HUD Controls"
      >
        Show UI
      </button>

      <div id="hud-top">
        <div className="hud-left-stack" id="hud-left">
          <div className="hud-bar-primary">
            <span className="brand-title">Wizard Chess</span>
            <span className="hud-sep" aria-hidden="true"></span>
            <span className="turn-status" id="status-pill">
              <span className="turn-dot" id="turn-dot"></span>
              <span id="turn-text">White to Move</span>
            </span>
            <span className="mode-badge" id="mode-badge">Playing as White</span>
          </div>

          <div className="clock-strip" id="clock-strip" aria-label="Chess Clocks">
            <div className="clock-box" id="clock-box-white">
              <span className="clock-side">White</span>
              <span className="clock-digits" id="clock-white">5:00</span>
            </div>
            <div className="clock-box" id="clock-box-black">
              <span className="clock-side">Black</span>
              <span className="clock-digits" id="clock-black">5:00</span>
            </div>
          </div>

          <div className="hud-telemetry-line" aria-live="polite">
            <span id="eval-readout">Eval: Equal</span>
            <span className="hud-dot-sep" aria-hidden="true">·</span>
            <span id="last-move-readout">Opening Position</span>
          </div>
        </div>

        <button
          type="button"
          className={`hud-btn mobile-controls-trigger ${mobileSheetOpen ? 'active' : ''}`}
          id="btn-mobile-controls"
          aria-expanded={mobileSheetOpen}
          aria-controls="hud-right"
          onClick={() => setMobileSheetOpen((prev) => !prev)}
        >
          {mobileSheetOpen ? 'Close' : 'Controls'}
        </button>

        <div
          className={`mobile-sheet-backdrop ${mobileSheetOpen ? 'open' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setMobileSheetOpen(false);
          }}
          aria-hidden="true"
        ></div>

        <div
          className={`hud-group ${mobileSheetOpen ? 'mobile-sheet-open' : ''}`}
          id="hud-right"
        >
          <div
            className="mobile-sheet-handle-wrap"
            onClick={(e) => {
              e.stopPropagation();
              setMobileSheetOpen(false);
            }}
            aria-hidden="true"
          >
            <div className="mobile-sheet-handle"></div>
          </div>

          <div className="mobile-sheet-header">
            <span className="mobile-sheet-title">Sanctum Controls</span>
            <button
              type="button"
              className="mobile-sheet-close"
              id="btn-mobile-sheet-close"
              onClick={(e) => {
                e.stopPropagation();
                setMobileSheetOpen(false);
              }}
              aria-label="Close Controls"
            >
              Close ✕
            </button>
          </div>

          <div className="mobile-sheet-section-label">Monumental Arena</div>
          <div className="segmented-control arena-switch" role="group" aria-label="Select 3D Arena">
            <button
              type="button"
              className="seg-btn active"
              data-arena="cathedral"
              title="Play inside the Gothic Cathedral Sanctum"
              onClick={() => setMobileSheetOpen(false)}
            >
              Cathedral
            </button>
            <button
              type="button"
              className="seg-btn"
              data-arena="monument"
              title="Play atop the Monumental Acropolis Pantheon"
              onClick={() => setMobileSheetOpen(false)}
            >
              Acropolis
            </button>
            <button
              type="button"
              className="seg-btn"
              data-arena="redfort"
              title="Play inside the Mughal Courtyard of the Red Fort (Lal Qila)"
              onClick={() => setMobileSheetOpen(false)}
            >
              Red Fort
            </button>
            <button
              type="button"
              className="seg-btn"
              data-arena="olympic"
              title="Play at center field of the Olympic Championship Stadium"
              onClick={() => setMobileSheetOpen(false)}
            >
              Olympic
            </button>
          </div>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">Match Actions</div>

          <button
            type="button"
            className="hud-btn"
            id="btn-undo"
            disabled
            title="Undo the last turn"
            onClick={() => setMobileSheetOpen(false)}
          >
            Undo
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-hint"
            title="Show a Grandmaster 3D tactical hint arc on the board"
            onClick={() => setMobileSheetOpen(false)}
          >
            Hint
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-ai-move"
            title="Let the AI make the next move immediately"
            onClick={() => setMobileSheetOpen(false)}
          >
            AI Move
          </button>
          <button
            type="button"
            className="hud-btn"
            id="btn-reset"
            title="Start a fresh game on the altar"
            onClick={() => setMobileSheetOpen(false)}
          >
            New
          </button>

          <div className="moves-wrap" ref={movesWrapRef}>
            <button
              type="button"
              className={`hud-btn moves-trigger ${movesOpen ? 'active' : ''}`}
              id="btn-moves-toggle"
              aria-expanded={movesOpen}
              onClick={() => {
                setMovesOpen((prev) => !prev);
                setStudioOpen(false);
              }}
              title="View Move History, Copy PGN, Offer Draw or Resign"
            >
              Moves {movesOpen ? '▴' : '▾'}
            </button>

            <div className={`moves-popover ${movesOpen ? 'open' : ''}`} id="moves-popover">
              <div className="studio-label">
                <span>Move History</span>
                <button
                  type="button"
                  className="inline-link-btn"
                  id="btn-copy-pgn"
                  title="Copy algebraic game notation (PGN) to clipboard"
                >
                  Copy PGN
                </button>
              </div>
              <div className="move-log-list" id="move-log-list">
                <div className="move-log-empty">No moves played yet</div>
              </div>
              <div className="moves-footer-actions">
                <button
                  type="button"
                  className="hud-btn"
                  id="btn-draw"
                  title="Declare an agreed draw"
                  onClick={() => {
                    setMovesOpen(false);
                    setMobileSheetOpen(false);
                  }}
                >
                  Offer Draw
                </button>
                <button
                  type="button"
                  className="hud-btn danger-btn"
                  id="btn-resign"
                  title="Resign the current match"
                  onClick={() => {
                    setMovesOpen(false);
                    setMobileSheetOpen(false);
                  }}
                >
                  Resign
                </button>
              </div>
            </div>
          </div>

          <div className="studio-wrap" ref={studioWrapRef}>
            <button
              type="button"
              className={`hud-btn studio-trigger ${studioOpen ? 'active' : ''}`}
              id="btn-studio-toggle"
              aria-expanded={studioOpen}
              onClick={() => {
                setStudioOpen((prev) => !prev);
                setMovesOpen(false);
              }}
              title="Open Match Mode, Clocks, Cameras, Atmosphere, Quality & Career Stats"
            >
              Studio {studioOpen ? '▴' : '▾'}
            </button>

            <div className={`studio-popover ${studioOpen ? 'open' : ''}`} id="studio-popover">
              <div className="studio-section">
                <div className="studio-label">
                  <span>Play Mode</span>
                  <span className="studio-sub">AI or Pass &amp; Play</span>
                </div>
                <div className="segmented-control" role="group" aria-label="Play Mode">
                  <button type="button" className="seg-btn active" data-play-mode="ai">
                    vs AI
                  </button>
                  <button type="button" className="seg-btn" data-play-mode="local2p">
                    2-Player
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Chess Clock</span>
                  <span className="studio-sub">Blitz &amp; Rapid</span>
                </div>
                <div className="segmented-control" role="group" aria-label="Time Control">
                  <button type="button" className="seg-btn active" data-time-control="0">
                    Off
                  </button>
                  <button type="button" className="seg-btn" data-time-control="180">
                    3m
                  </button>
                  <button type="button" className="seg-btn" data-time-control="300">
                    5m
                  </button>
                  <button type="button" className="seg-btn" data-time-control="600">
                    10m
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>AI Strength</span>
                </div>
                <div className="segmented-control" role="group" aria-label="AI Difficulty">
                  <button type="button" className="seg-btn" data-ai-level="novice">
                    Novice
                  </button>
                  <button type="button" className="seg-btn active" data-ai-level="tactician">
                    Tactician
                  </button>
                  <button type="button" className="seg-btn" data-ai-level="grandmaster">
                    Master
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Camera Views</span>
                  <span className="studio-sub">Tap active to flip</span>
                </div>
                <div className="studio-grid-2">
                  <button
                    type="button"
                    className="hud-btn active"
                    id="btn-cam-player"
                    title="Player Camera (Click again to flip White / Black view)"
                  >
                    Player Cam
                  </button>
                  <button
                    type="button"
                    className="hud-btn"
                    id="btn-cam-top"
                    title="Overhead Board View (Click again to flip White / Black orientation)"
                  >
                    Overhead
                  </button>
                  <button
                    type="button"
                    className="hud-btn"
                    id="btn-cam-side"
                    title="Side Profile View (Click again to switch East / West side)"
                  >
                    Side
                  </button>
                  <button
                    type="button"
                    className="hud-btn"
                    id="btn-cam-wide"
                    title="Wide Scenic View (Click again to switch North / South vista)"
                  >
                    Cathedral
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Atmosphere Mood</span>
                </div>
                <div className="segmented-control" role="group" aria-label="Atmosphere Mood">
                  <button type="button" className="seg-btn active" data-mood="sanctum">
                    Sanctum
                  </button>
                  <button type="button" className="seg-btn" data-mood="golden">
                    Golden
                  </button>
                  <button type="button" className="seg-btn" data-mood="moonlit">
                    Moonlit
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Visual Quality</span>
                </div>
                <div className="segmented-control" role="group" aria-label="Visual Quality">
                  <button type="button" className="seg-btn active" data-quality="ultra">
                    Ultra
                  </button>
                  <button type="button" className="seg-btn" data-quality="high">
                    High
                  </button>
                  <button type="button" className="seg-btn" data-quality="performance">
                    Perf
                  </button>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Career Record</span>
                  <button
                    type="button"
                    className="inline-link-btn"
                    id="btn-reset-stats"
                    title="Reset local match record"
                  >
                    Reset
                  </button>
                </div>
                <div className="stats-grid">
                  <div className="stat-cell">
                    <span className="stat-val" id="stats-wins">0</span>
                    <span className="stat-lbl">Wins</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-val" id="stats-draws">0</span>
                    <span className="stat-lbl">Draws</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-val" id="stats-losses">0</span>
                    <span className="stat-lbl">Losses</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-val" id="stats-streak">0</span>
                    <span className="stat-lbl">Streak</span>
                  </div>
                </div>
              </div>

              <div className="studio-section">
                <div className="studio-label">
                  <span>Side, Audio &amp; Display</span>
                </div>
                <div className="studio-grid-actions">
                  <button
                    type="button"
                    className="hud-btn"
                    id="btn-side-toggle"
                    title="Switch between Playing as White and Playing as Black"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setStudioOpen(false);
                    }}
                  >
                    Play as Black
                  </button>
                  <button
                    type="button"
                    className="hud-btn active"
                    id="btn-audio-toggle"
                    title="Toggle Arena Acoustics (Shortcut: M)"
                    aria-pressed="true"
                  >
                    Sound: On [M]
                  </button>
                  <button
                    type="button"
                    className="hud-btn"
                    id="btn-hide-ui"
                    title="Toggle HUD visibility (Shortcut: H)"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setStudioOpen(false);
                    }}
                  >
                    Hide UI [H]
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mobile-sheet-hint">
            <strong>Touch:</strong> Tap Piece to Move &nbsp;•&nbsp; 1-Finger Drag: Orbit &nbsp;•&nbsp; 2-Finger Drag: Pan &nbsp;•&nbsp; Pinch: Zoom
          </div>
        </div>
      </div>

      <div id="hud-bottom">
        <div className="hint-strip" id="controls-hint">
          <strong>Controls:</strong> Click Piece to Move · Drag: Orbit · Right-Drag: Pan · Scroll: Zoom · WASD + R/F: Fly · M: Sound · H: Hide UI
        </div>
        <div className="captured-strip" id="captured-tray"></div>
      </div>

      <div id="promotion-modal" role="dialog" aria-modal="true" aria-labelledby="promo-title">
        <div className="promo-card">
          <div className="promo-kicker">Pawn Ascension</div>
          <div className="promo-title" id="promo-title">Choose Promotion Piece</div>
          <div className="promo-grid">
            <button type="button" className="promo-btn" data-promote="queen">
              <span className="promo-glyph">♕</span>
              <span className="promo-name">Queen</span>
            </button>
            <button type="button" className="promo-btn" data-promote="rook">
              <span className="promo-glyph">♖</span>
              <span className="promo-name">Rook</span>
            </button>
            <button type="button" className="promo-btn" data-promote="bishop">
              <span className="promo-glyph">♗</span>
              <span className="promo-name">Bishop</span>
            </button>
            <button type="button" className="promo-btn" data-promote="knight">
              <span className="promo-glyph">♘</span>
              <span className="promo-name">Knight</span>
            </button>
          </div>
          <button type="button" className="promo-cancel" id="btn-promo-cancel">
            Cancel Move
          </button>
        </div>
      </div>

      <div id="checkmate-overlay" role="status" aria-live="polite">
        <div className="checkmate-banner">
          <div className="checkmate-ornament">✦ &nbsp; Sanctum Judgment &nbsp; ✦</div>
          <div className="checkmate-crown" id="checkmate-crown">♔</div>
          <div className="checkmate-title" id="checkmate-title">Checkmate</div>
          <div className="checkmate-rule"></div>
          <div className="checkmate-subtitle" id="checkmate-subtitle">
            White Triumphs • The Black King Has Fallen
          </div>
          <div className="checkmate-actions">
            <button type="button" className="checkmate-btn" id="btn-checkmate-replay">
              Replay King Fall
            </button>
            <button type="button" className="checkmate-btn" id="btn-checkmate-newgame">
              New Game
            </button>
            <button type="button" className="checkmate-btn secondary" id="btn-checkmate-dismiss">
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
