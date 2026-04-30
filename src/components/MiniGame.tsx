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

/* ---------- Runner: jump obstacles, survive 30s ---------- */
function Runner({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const stateRef = useRef({ y: 0, vy: 0, t: 0, obs: [] as number[], spawn: 0, alive: true, ended: false });

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const W = (canvas.width = 480);
    const H = (canvas.height = 240);
    const ground = H - 40;
    const player = { x: 80, w: 30, h: 40 };
    const s = stateRef.current;
    s.y = 0;
    let raf = 0;
    let last = performance.now();
    function jump() {
      if (s.y === 0) s.vy = -10;
    }
    canvas.onclick = jump;
    canvas.ontouchstart = (e) => {
      e.preventDefault();
      jump();
    };
    function key(e: KeyboardEvent) {
      if (e.code === 'Space' || e.key === 'ArrowUp') jump();
    }
    window.addEventListener('keydown', key);

    function loop(now: number) {
      const dt = Math.min(40, now - last);
      last = now;
      if (!s.alive) return;
      s.t += dt;
      // physics
      s.vy += 0.6;
      s.y += s.vy;
      if (s.y > 0) {
        s.y = 0;
        s.vy = 0;
      }
      // spawn
      s.spawn -= dt;
      if (s.spawn <= 0) {
        s.obs.push(W);
        s.spawn = 700 + Math.random() * 800;
      }
      // move
      for (let i = 0; i < s.obs.length; i++) s.obs[i] -= 4;
      s.obs = s.obs.filter((x) => x > -40);
      // collide
      const py = ground - player.h + s.y;
      for (const ox of s.obs) {
        if (ox < player.x + player.w && ox + 30 > player.x && py + player.h > ground - 30) {
          s.alive = false;
          if (!s.ended) {
            s.ended = true;
            onLose();
          }
          break;
        }
      }
      // score = time survived
      const sec = Math.floor(s.t / 1000);
      setScore(sec);
      if (sec >= 30 && !s.ended) {
        s.ended = true;
        s.alive = false;
        onWin();
        return;
      }
      // draw
      ctx.clearRect(0, 0, W, H);
      // ground
      ctx.strokeStyle = '#a4842b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, ground);
      ctx.lineTo(W, ground);
      ctx.stroke();
      // player
      ctx.fillStyle = '#5e4a13';
      ctx.fillRect(player.x, py, player.w, player.h);
      // obstacles
      ctx.fillStyle = '#b3261e';
      for (const ox of s.obs) ctx.fillRect(ox, ground - 30, 30, 30);
      // hud
      ctx.fillStyle = '#2a1d08';
      ctx.font = 'bold 16px Heebo';
      ctx.textAlign = 'left';
      ctx.fillText(`זמן: ${sec}s / 30`, 12, 20);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', key);
      stateRef.current.alive = false;
    };
  }, [onWin, onLose]);

  return (
    <div>
      <canvas ref={ref} className="minigame mx-auto" />
      <p className="text-center text-sm text-parchment/70 mt-2">
        🦘 לחץ/י על המסך או רווח לקפיצה. שרוד 30 שניות!
      </p>
    </div>
  );
}

/* ---------- Snake: collect 12 stars, avoid walls/self ---------- */
function Snake({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [len, setLen] = useState(3);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const cell = 20;
    const cols = 24;
    const rows = 16;
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    let snake = [{ x: 10, y: 8 }];
    let dir = { x: 1, y: 0 };
    let pendingDir = dir;
    let food = randFood();
    let target = 12;
    let alive = true;
    let ended = false;

    function randFood() {
      let p: { x: number; y: number };
      do {
        p = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
      } while (snake.some((s) => s.x === p.x && s.y === p.y));
      return p;
    }

    function setDir(dx: number, dy: number) {
      if (dx === -dir.x && dy === -dir.y) return;
      pendingDir = { x: dx, y: dy };
    }

    function key(e: KeyboardEvent) {
      if (e.key === 'ArrowUp') setDir(0, -1);
      else if (e.key === 'ArrowDown') setDir(0, 1);
      else if (e.key === 'ArrowLeft') setDir(-1, 0);
      else if (e.key === 'ArrowRight') setDir(1, 0);
    }
    window.addEventListener('keydown', key);

    let touchStart: { x: number; y: number } | null = null;
    canvas.ontouchstart = (e) => {
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    };
    canvas.ontouchend = (e) => {
      if (!touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
      touchStart = null;
    };

    let timer = 0;
    let last = performance.now();
    let raf = 0;
    function loop(now: number) {
      const dt = now - last;
      last = now;
      timer += dt;
      if (timer > 110 && alive) {
        timer = 0;
        dir = pendingDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows) {
          alive = false;
          if (!ended) {
            ended = true;
            onLose();
          }
        } else if (snake.some((s) => s.x === head.x && s.y === head.y)) {
          alive = false;
          if (!ended) {
            ended = true;
            onLose();
          }
        } else {
          snake.unshift(head);
          if (head.x === food.x && head.y === food.y) {
            setLen(snake.length);
            if (snake.length >= target && !ended) {
              ended = true;
              alive = false;
              onWin();
            } else {
              food = randFood();
            }
          } else {
            snake.pop();
          }
        }
      }
      // draw — light theme
      ctx.fillStyle = '#fdf6e0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // soft grid
      ctx.strokeStyle = 'rgba(164, 132, 43, 0.15)';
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
      ctx.fillStyle = '#a4842b';
      ctx.font = 'bold 18px Heebo';
      ctx.fillText('★', food.x * cell + 3, food.y * cell + 17);
      ctx.fillStyle = '#147a39';
      snake.forEach((s) => {
        ctx.fillRect(s.x * cell + 2, s.y * cell + 2, cell - 4, cell - 4);
      });
      ctx.fillStyle = '#2a1d08';
      ctx.font = 'bold 16px Heebo';
      ctx.fillText(`אורך: ${snake.length} / ${target}`, 8, canvas.height - 8);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', key);
    };
  }, [onWin, onLose]);

  return (
    <div>
      <canvas ref={ref} className="minigame mx-auto" />
      <p className="text-center text-sm text-parchment/70 mt-2">
        🐍 חצים או החלקה במסך לכיוון. אסוף 12 כוכבים!
      </p>
    </div>
  );
}

/* ---------- CoinsCatch: catch 15 stars, avoid skulls ---------- */
function CoinsCatch({ onWin, onLose }: { onWin: () => void; onLose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const W = (canvas.width = 480);
    const H = (canvas.height = 360);
    const player = { x: W / 2 - 30, w: 60, h: 14, y: H - 24 };
    const items: Array<{ x: number; y: number; vy: number; type: 'star' | 'skull' }> = [];
    let collected = 0;
    let lives = 3;
    let target = 15;
    let raf = 0;
    let spawn = 0;
    let ended = false;

    function move(x: number) {
      player.x = Math.max(0, Math.min(W - player.w, x - player.w / 2));
    }
    canvas.onmousemove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      move((e.clientX - rect.left) * scale);
    };
    canvas.ontouchmove = (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      move((e.touches[0].clientX - rect.left) * scale);
    };
    canvas.ontouchstart = (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      move((e.touches[0].clientX - rect.left) * scale);
    };

    let last = performance.now();
    function loop(now: number) {
      const dt = now - last;
      last = now;
      spawn -= dt;
      if (spawn <= 0) {
        items.push({
          x: Math.random() * (W - 24),
          y: -24,
          vy: 2 + Math.random() * 2,
          type: Math.random() < 0.78 ? 'star' : 'skull',
        });
        spawn = 500 + Math.random() * 500;
      }
      for (const it of items) it.y += it.vy;
      // collisions
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (
          it.y + 24 >= player.y &&
          it.y <= player.y + player.h &&
          it.x + 20 >= player.x &&
          it.x <= player.x + player.w
        ) {
          if (it.type === 'star') {
            collected++;
            if (collected >= target && !ended) {
              ended = true;
              onWin();
              return;
            }
          } else {
            lives--;
            if (lives <= 0 && !ended) {
              ended = true;
              onLose();
              return;
            }
          }
          items.splice(i, 1);
        } else if (it.y > H) {
          items.splice(i, 1);
        }
      }
      // draw — light theme
      ctx.fillStyle = '#fdf6e0';
      ctx.fillRect(0, 0, W, H);
      // basket
      ctx.fillStyle = '#5e4a13';
      ctx.fillRect(player.x, player.y, player.w, player.h);
      // items
      ctx.font = '24px serif';
      for (const it of items) ctx.fillText(it.type === 'star' ? '⭐' : '💀', it.x, it.y + 24);
      // hud
      ctx.fillStyle = '#2a1d08';
      ctx.font = 'bold 16px Heebo';
      ctx.fillText(`כוכבים: ${collected}/${target}    חיים: ${'❤️'.repeat(lives)}`, 12, 20);
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [onWin, onLose]);

  return (
    <div>
      <canvas ref={ref} className="minigame mx-auto" />
      <p className="text-center text-sm text-parchment/70 mt-2">
        ⭐ הזז את הסל עם העכבר/אצבע. תפוס 15 כוכבים בלי לאבד 3 חיים!
      </p>
    </div>
  );
}
