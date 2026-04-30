'use client';
import { useEffect, useRef, useState } from 'react';

type Kind = 'runner' | 'snake' | 'coins';

export default function MiniGame({
  kind,
  onWin,
  onLose,
}: {
  kind: Kind;
  onWin: () => void;
  onLose: () => void;
}) {
  if (kind === 'runner') return <Runner onWin={onWin} onLose={onLose} />;
  if (kind === 'snake') return <Snake onWin={onWin} onLose={onLose} />;
  return <CoinsCatch onWin={onWin} onLose={onLose} />;
}

/**
 * Capture the latest callback in a ref so the effect that runs the game loop
 * can use it without having to depend on it. Without this, the game loop
 * restarts every time the parent re-renders (e.g. after `apiRefresh`).
 */
function useLatest<T extends (...args: any[]) => any>(fn: T) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  return ref;
}

/* ---------------- Runner: jump obstacles, survive 30s ---------------- */
function Runner({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winRef = useLatest(onWin);
  const loseRef = useLatest(onLose);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const W = (canvas.width = 480);
    const H = (canvas.height = 240);
    const ground = H - 40;
    const player = { x: 80, w: 30, h: 40 };
    const state = {
      y: 0,
      vy: 0,
      t: 0,
      obs: [] as number[],
      spawn: 1800, // grace period before first obstacle
      alive: true,
      ended: false,
    };

    function jump() {
      if (state.y === 0 && state.alive) state.vy = -11;
    }
    function onClick() {
      jump();
    }
    function onTouch(e: TouchEvent) {
      e.preventDefault();
      jump();
    }
    function onKey(e: KeyboardEvent) {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
    }
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('touchstart', onTouch, { passive: false });
    window.addEventListener('keydown', onKey);

    let raf = 0;
    let last = performance.now();

    function loop(now: number) {
      const dt = Math.min(40, now - last);
      last = now;
      if (state.alive) {
        state.t += dt;
        // physics
        state.vy += 0.55;
        state.y += state.vy;
        if (state.y > 0) {
          state.y = 0;
          state.vy = 0;
        }
        // spawn obstacles
        state.spawn -= dt;
        if (state.spawn <= 0) {
          state.obs.push(W);
          state.spawn = 900 + Math.random() * 700; // 0.9-1.6s gap
        }
        // move obstacles
        for (let i = 0; i < state.obs.length; i++) state.obs[i] -= 4.2;
        state.obs = state.obs.filter((x) => x > -40);
        // collide
        const py = ground - player.h + state.y;
        for (const ox of state.obs) {
          if (
            ox < player.x + player.w &&
            ox + 30 > player.x &&
            py + player.h > ground - 30
          ) {
            state.alive = false;
            if (!state.ended) {
              state.ended = true;
              loseRef.current();
            }
            break;
          }
        }
        const sec = Math.floor(state.t / 1000);
        setScore(sec);
        if (sec >= 30 && !state.ended) {
          state.ended = true;
          state.alive = false;
          winRef.current();
        }
      }
      // ----- draw -----
      ctx.clearRect(0, 0, W, H);
      // ground
      ctx.strokeStyle = '#a4842b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, ground);
      ctx.lineTo(W, ground);
      ctx.stroke();
      // player (warm brown rect)
      const py = ground - player.h + state.y;
      ctx.fillStyle = '#5e4a13';
      ctx.fillRect(player.x, py, player.w, player.h);
      ctx.fillStyle = '#fdf6e0';
      ctx.fillRect(player.x + 6, py + 8, 6, 6); // eye
      // obstacles
      ctx.fillStyle = '#b3261e';
      for (const ox of state.obs) ctx.fillRect(ox, ground - 30, 30, 30);
      // hud
      ctx.fillStyle = '#2a1d08';
      ctx.font = 'bold 18px Heebo';
      ctx.textAlign = 'right';
      ctx.fillText(`זמן: ${Math.floor(state.t / 1000)}s / 30`, W - 12, 24);
      ctx.textAlign = 'left';
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('click', onClick);
      canvas.removeEventListener('touchstart', onTouch);
      window.removeEventListener('keydown', onKey);
      state.alive = false;
    };
  }, [started, winRef, loseRef]);

  return (
    <div className="space-y-3">
      <canvas ref={canvasRef} className="minigame mx-auto" width={480} height={240} />
      {!started ? (
        <div className="text-center space-y-2">
          <p className="text-sm text-parchment/80">
            🦘 לחץ/י על המסך, רווח או חץ למעלה כדי לקפוץ. שרוד/י 30 שניות!
          </p>
          <button onClick={() => setStarted(true)} className="btn-gold">
            התחל את המשחק
          </button>
        </div>
      ) : (
        <div className="text-center text-parchment/70 text-sm">
          ⏱ זמן: <b>{score}</b>s / 30
        </div>
      )}
    </div>
  );
}

/* ---------------- Snake: collect 12 stars, avoid walls/self ---------------- */
function Snake({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winRef = useLatest(onWin);
  const loseRef = useLatest(onLose);
  const [len, setLen] = useState(1);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const cell = 22;
    const cols = 22;
    const rows = 14;
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    const target = 12;

    let snake = [{ x: 10, y: 7 }];
    let dir = { x: 1, y: 0 };
    let pendingDir = dir;
    let food = randFood();
    let alive = true;
    let ended = false;

    function randFood() {
      let p: { x: number; y: number };
      do {
        p = {
          x: Math.floor(Math.random() * cols),
          y: Math.floor(Math.random() * rows),
        };
      } while (snake.some((s) => s.x === p.x && s.y === p.y));
      return p;
    }
    function setDir(dx: number, dy: number) {
      if (dx === -dir.x && dy === -dir.y) return;
      pendingDir = { x: dx, y: dy };
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowUp') {
        setDir(0, -1);
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        setDir(0, 1);
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        setDir(-1, 0);
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        setDir(1, 0);
        e.preventDefault();
      }
    }
    window.addEventListener('keydown', onKey);

    let touchStart: { x: number; y: number } | null = null;
    function onTouchStart(e: TouchEvent) {
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    }
    function onTouchEnd(e: TouchEvent) {
      if (!touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        touchStart = null;
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
      touchStart = null;
    }
    canvas.addEventListener('touchstart', onTouchStart, { passive: true });
    canvas.addEventListener('touchend', onTouchEnd, { passive: true });

    let timer = 0;
    let last = performance.now();
    let raf = 0;
    function loop(now: number) {
      const dt = now - last;
      last = now;
      if (!alive) return;
      timer += dt;
      if (timer > 140) {
        timer = 0;
        dir = pendingDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (
          head.x < 0 ||
          head.x >= cols ||
          head.y < 0 ||
          head.y >= rows ||
          snake.some((s) => s.x === head.x && s.y === head.y)
        ) {
          alive = false;
          if (!ended) {
            ended = true;
            loseRef.current();
          }
        } else {
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            setLen(snake.length);
            if (snake.length >= target && !ended) {
              ended = true;
              alive = false;
              winRef.current();
            } else {
              food = randFood();
            }
          } else {
            snake.pop();
          }
        }
      }
      // ----- draw -----
      ctx.fillStyle = '#fdf6e0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // grid
      ctx.strokeStyle = 'rgba(164, 132, 43, 0.18)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= cols; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cell, 0);
        ctx.lineTo(x * cell, rows * cell);
        ctx.stroke();
      }
      for (let y = 0; y <= rows; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cell);
        ctx.lineTo(cols * cell, y * cell);
        ctx.stroke();
      }
      // food
      ctx.fillStyle = '#a4842b';
      ctx.font = 'bold 20px Heebo';
      ctx.textAlign = 'left';
      ctx.fillText('★', food.x * cell + 4, food.y * cell + 18);
      // snake
      ctx.fillStyle = '#147a39';
      for (let i = 0; i < snake.length; i++) {
        const s = snake[i];
        ctx.fillRect(s.x * cell + 2, s.y * cell + 2, cell - 4, cell - 4);
      }
      // head
      ctx.fillStyle = '#0d4d24';
      ctx.fillRect(snake[0].x * cell + 4, snake[0].y * cell + 4, cell - 8, cell - 8);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchend', onTouchEnd);
      alive = false;
    };
  }, [started, winRef, loseRef]);

  return (
    <div className="space-y-3">
      <canvas ref={canvasRef} className="minigame mx-auto" />
      {!started ? (
        <div className="text-center space-y-2">
          <p className="text-sm text-parchment/80">
            🐍 חצים במקלדת או החלקה במסך לכיוון הרצוי. אסוף/י 12 כוכבים בלי להיתקל!
          </p>
          <button onClick={() => setStarted(true)} className="btn-gold">
            התחל את המשחק
          </button>
        </div>
      ) : (
        <div className="text-center text-parchment/70 text-sm">
          🐍 אורך: <b>{len}</b> / 12
        </div>
      )}
    </div>
  );
}

/* ---------------- CoinsCatch: catch 15 stars, avoid skulls ---------------- */
function CoinsCatch({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winRef = useLatest(onWin);
  const loseRef = useLatest(onLose);
  const [collected, setCollected] = useState(0);
  const [lives, setLives] = useState(3);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    const W = (canvas.width = 480);
    const H = (canvas.height = 360);
    const player = { x: W / 2 - 40, w: 80, h: 16, y: H - 28 };
    const items: Array<{ x: number; y: number; vy: number; type: 'star' | 'skull' }> = [];
    const target = 15;
    let collectedLocal = 0;
    let livesLocal = 3;
    let raf = 0;
    let spawn = 800; // first spawn delay
    let ended = false;
    let last = performance.now();

    function moveTo(x: number) {
      player.x = Math.max(0, Math.min(W - player.w, x - player.w / 2));
    }
    function clientToCanvasX(clientX: number) {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      return (clientX - rect.left) * scale;
    }
    function onMouseMove(e: MouseEvent) {
      moveTo(clientToCanvasX(e.clientX));
    }
    function onTouch(e: TouchEvent) {
      e.preventDefault();
      const t = e.touches[0];
      if (!t) return;
      moveTo(clientToCanvasX(t.clientX));
    }
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('touchstart', onTouch, { passive: false });
    canvas.addEventListener('touchmove', onTouch, { passive: false });

    function loop(now: number) {
      const dt = now - last;
      last = now;
      if (ended) return;

      spawn -= dt;
      if (spawn <= 0) {
        items.push({
          x: Math.random() * (W - 28),
          y: -28,
          vy: 1.8 + Math.random() * 1.6,
          type: Math.random() < 0.78 ? 'star' : 'skull',
        });
        spawn = 600 + Math.random() * 500;
      }
      for (const it of items) it.y += it.vy * (dt / 16); // frame-independent

      // collisions
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        const hit =
          it.y + 24 >= player.y &&
          it.y <= player.y + player.h &&
          it.x + 22 >= player.x &&
          it.x <= player.x + player.w;
        if (hit) {
          if (it.type === 'star') {
            collectedLocal++;
            setCollected(collectedLocal);
            if (collectedLocal >= target && !ended) {
              ended = true;
              winRef.current();
              return;
            }
          } else {
            livesLocal--;
            setLives(livesLocal);
            if (livesLocal <= 0 && !ended) {
              ended = true;
              loseRef.current();
              return;
            }
          }
          items.splice(i, 1);
        } else if (it.y > H) {
          items.splice(i, 1);
        }
      }
      // ----- draw -----
      ctx.fillStyle = '#fdf6e0';
      ctx.fillRect(0, 0, W, H);
      // basket
      ctx.fillStyle = '#5e4a13';
      ctx.fillRect(player.x, player.y, player.w, player.h);
      ctx.fillStyle = '#a4842b';
      ctx.fillRect(player.x, player.y, player.w, 4);
      // items
      ctx.font = '28px serif';
      ctx.textAlign = 'left';
      for (const it of items)
        ctx.fillText(it.type === 'star' ? '⭐' : '💀', it.x, it.y + 24);
      // hud
      ctx.fillStyle = '#2a1d08';
      ctx.font = 'bold 18px Heebo';
      ctx.fillText(`⭐ ${collectedLocal}/${target}    ❤️ ${livesLocal}`, 12, 24);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('touchstart', onTouch);
      canvas.removeEventListener('touchmove', onTouch);
      ended = true;
    };
  }, [started, winRef, loseRef]);

  return (
    <div className="space-y-3">
      <canvas ref={canvasRef} className="minigame mx-auto" width={480} height={360} />
      {!started ? (
        <div className="text-center space-y-2">
          <p className="text-sm text-parchment/80">
            ⭐ הזיזי את הסל עם העכבר או האצבע. אסוף/י 15 כוכבים — והיזהר/י מגולגלות 💀
          </p>
          <button onClick={() => setStarted(true)} className="btn-gold">
            התחל את המשחק
          </button>
        </div>
      ) : (
        <div className="text-center text-parchment/70 text-sm">
          ⭐ <b>{collected}</b>/15 · ❤️ <b>{lives}</b>
        </div>
      )}
    </div>
  );
}
