import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MilestoneIconType } from '../../models/portfolio.model';
import { I18nService } from '../../services/i18n.service';
import { ThemeService } from '../../services/theme.service';

interface GridPoint {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

type GameStatus = 'ready' | 'playing' | 'gameover' | 'victory';

const GRID_SIZE = 13;
const CANVAS_LOGICAL_SIZE = 390;
const CELL_SIZE = CANVAS_LOGICAL_SIZE / GRID_SIZE;

@Component({
  selector: 'app-journey-game-modal',
  templateUrl: './journey-game-modal.html',
  styleUrl: './journey-game-modal.scss',
})
export class JourneyGameModalComponent implements OnDestroy {
  protected readonly i18n = inject(I18nService);
  private readonly themeService = inject(ThemeService);
  private readonly document = inject(DOCUMENT);

  readonly open = input<boolean>(false);
  readonly closed = output<void>();

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('gameCanvas');

  protected readonly status = signal<GameStatus>('ready');
  protected readonly collectedCount = signal<number>(0);
  protected readonly lastCollectedIndex = signal<number | null>(null);

  protected readonly totalMilestones = computed(
    () => this.i18n.content().game.milestones.length,
  );

  protected readonly lastCollectedMilestone = computed(() => {
    const idx = this.lastCollectedIndex();
    const list = this.i18n.content().game.milestones;
    return idx !== null && idx >= 0 && idx < list.length ? list[idx] : null;
  });

  protected readonly nextMilestone = computed(() => {
    const idx = this.collectedCount();
    const list = this.i18n.content().game.milestones;
    return idx < list.length ? list[idx] : null;
  });

  protected readonly currentStageLabel = computed(() => {
    const last = this.lastCollectedMilestone();
    return last ? last.stageLabel : this.i18n.content().game.initialStageLabel;
  });

  // Mutable engine state (kept outside Angular signals for smooth 60fps rendering)
  private snake: GridPoint[] = [];
  private collectedIcons: MilestoneIconType[] = [];
  private direction: GridPoint = { x: 1, y: 0 };
  private directionQueue: GridPoint[] = [];
  private targetPos: GridPoint | null = null;
  private particles: Particle[] = [];

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private stepAccumulator = 0;
  private touchStartX = 0;
  private touchStartY = 0;

  constructor() {
    effect(() => {
      const isOpen = this.open();
      const canvasEl = this.canvasRef()?.nativeElement;

      if (isOpen && canvasEl) {
        this.document.body.style.overflow = 'hidden';
        this.resetGame();
        this.startLoop();
      } else if (!isOpen) {
        this.document.body.style.overflow = '';
        this.stopLoop();
      }
    });
  }

  ngOnDestroy(): void {
    this.document.body.style.overflow = '';
    this.stopLoop();
  }

  @HostListener('window:keydown', ['$event'])
  protected onKeyDown(event: KeyboardEvent): void {
    if (!this.open()) {
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeModal();
      return;
    }

    const currentStatus = this.status();
    if ((currentStatus === 'gameover' || currentStatus === 'victory') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.resetGame();
      return;
    }

    const mapped = this.mapKeyToDirection(event.key);
    if (mapped) {
      event.preventDefault();
      this.applyDirectionInput(mapped);
    }
  }

  protected onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 0) {
      return;
    }
    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
  }

  protected onTouchEnd(event: TouchEvent): void {
    if (event.changedTouches.length === 0) {
      return;
    }
    const dx = event.changedTouches[0].clientX - this.touchStartX;
    const dy = event.changedTouches[0].clientY - this.touchStartY;
    const threshold = 22;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) {
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      this.applyDirectionInput(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
    } else {
      this.applyDirectionInput(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
    }
  }

  protected steer(dx: number, dy: number): void {
    this.applyDirectionInput({ x: dx, y: dy });
  }

  protected resetGame(): void {
    const center = Math.floor(GRID_SIZE / 2);
    this.snake = [{ x: center, y: center }];
    this.collectedIcons = [];
    this.direction = { x: 1, y: 0 };
    this.directionQueue = [];
    this.particles = [];
    this.stepAccumulator = 0;
    this.lastFrameTime = performance.now();

    this.collectedCount.set(0);
    this.lastCollectedIndex.set(null);
    this.status.set('ready');

    this.spawnNextTarget();
  }

  protected closeModal(): void {
    this.stopLoop();
    this.closed.emit();
  }

  private mapKeyToDirection(key: string): GridPoint | null {
    switch (key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        return { x: 0, y: -1 };
      case 'ArrowDown':
      case 's':
      case 'S':
        return { x: 0, y: 1 };
      case 'ArrowLeft':
      case 'a':
      case 'A':
        return { x: -1, y: 0 };
      case 'ArrowRight':
      case 'd':
      case 'D':
        return { x: 1, y: 0 };
      default:
        return null;
    }
  }

  private applyDirectionInput(next: GridPoint): void {
    const currentStatus = this.status();
    if (currentStatus === 'gameover' || currentStatus === 'victory') {
      return;
    }

    if (currentStatus === 'ready') {
      this.direction = next;
      this.directionQueue = [];
      this.stepAccumulator = 0;
      this.status.set('playing');
      this.advanceSnake();
      return;
    }

    const reference =
      this.directionQueue.length > 0
        ? this.directionQueue[this.directionQueue.length - 1]
        : this.direction;

    // Prevent reversing directly into the opposite direction when tail exists
    if (this.snake.length > 1 && reference.x + next.x === 0 && reference.y + next.y === 0) {
      return;
    }

    if (reference.x === next.x && reference.y === next.y) {
      return;
    }

    if (this.directionQueue.length < 2) {
      this.directionQueue.push(next);
    }
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastFrameTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(now - this.lastFrameTime, 80);
      this.lastFrameTime = now;

      this.update(dt);
      this.render(now);

      this.rafId = window.requestAnimationFrame(loop);
    };

    this.rafId = window.requestAnimationFrame(loop);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private update(dt: number): void {
    this.updateParticles(dt);

    if (this.status() !== 'playing') {
      return;
    }

    const stepInterval = Math.max(150, 178 - this.collectedCount() * 5);
    this.stepAccumulator += dt;

    while (this.stepAccumulator >= stepInterval) {
      this.stepAccumulator -= stepInterval;
      this.advanceSnake();
      if (this.status() !== 'playing') {
        break;
      }
    }
  }

  private advanceSnake(): void {
    if (this.directionQueue.length > 0) {
      const queued = this.directionQueue.shift();
      if (queued) {
        this.direction = queued;
      }
    }

    const head = this.snake[0];
    const nextHead: GridPoint = {
      x: (head.x + this.direction.x + GRID_SIZE) % GRID_SIZE,
      y: (head.y + this.direction.y + GRID_SIZE) % GRID_SIZE,
    };

    const willCollect =
      this.targetPos !== null &&
      nextHead.x === this.targetPos.x &&
      nextHead.y === this.targetPos.y;

    // Last tail cell vacates unless growing this tick
    const collisionBody = willCollect ? this.snake : this.snake.slice(0, -1);
    const hitSelf = collisionBody.some((seg) => seg.x === nextHead.x && seg.y === nextHead.y);

    if (hitSelf) {
      this.status.set('gameover');
      return;
    }

    this.snake.unshift(nextHead);

    if (willCollect && this.targetPos) {
      const milestones = this.i18n.content().game.milestones;
      const idx = this.collectedCount();
      const milestone = milestones[idx];

      if (milestone) {
        this.collectedIcons.push(milestone.icon);
        this.lastCollectedIndex.set(idx);
      }

      const nextCount = idx + 1;
      this.collectedCount.set(nextCount);
      this.spawnBurst(this.targetPos.x, this.targetPos.y, nextCount >= milestones.length ? 24 : 12);

      if (nextCount >= milestones.length) {
        this.targetPos = null;
        this.status.set('victory');
      } else {
        this.spawnNextTarget();
      }
    } else {
      this.snake.pop();
    }
  }

  private spawnNextTarget(): void {
    const occupied = new Set(this.snake.map((p) => `${p.x},${p.y}`));
    const free: GridPoint[] = [];

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (!occupied.has(`${x},${y}`)) {
          free.push({ x, y });
        }
      }
    }

    if (free.length === 0) {
      this.targetPos = null;
      return;
    }

    // Prefer cells at least 2 steps away from head for better pacing
    const head = this.snake[0];
    const comfortable = free.filter(
      (p) => Math.abs(p.x - head.x) + Math.abs(p.y - head.y) >= 3,
    );
    const pool = comfortable.length > 0 ? comfortable : free;
    this.targetPos = pool[Math.floor(Math.random() * pool.length)];
  }

  private spawnBurst(gridX: number, gridY: number, count: number): void {
    const cx = (gridX + 0.5) * CELL_SIZE;
    const cy = (gridY + 0.5) * CELL_SIZE;
    const isDark = this.themeService.theme() === 'dark';
    const colors = isDark
      ? ['#5cd0e4', '#38acc2', '#9fe7f5', '#f6d57a']
      : ['#0f5264', '#1e889e', '#38abc0', '#d9a441'];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const speed = 0.045 + Math.random() * 0.09;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 480 + Math.random() * 280,
        size: 2.2 + Math.random() * 2.4,
        color: colors[i % colors.length],
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  private render(now: number): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPx = CANVAS_LOGICAL_SIZE * dpr;
    if (canvas.width !== targetPx || canvas.height !== targetPx) {
      canvas.width = targetPx;
      canvas.height = targetPx;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const isDark = this.themeService.theme() === 'dark';
    const palette = this.getPalette(isDark);

    // 1. Board background
    ctx.fillStyle = palette.boardBg;
    ctx.fillRect(0, 0, CANVAS_LOGICAL_SIZE, CANVAS_LOGICAL_SIZE);

    // Subtle grid lines
    ctx.strokeStyle = palette.gridLine;
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID_SIZE; i++) {
      const pos = i * CELL_SIZE + 0.5;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, CANVAS_LOGICAL_SIZE);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, pos);
      ctx.lineTo(CANVAS_LOGICAL_SIZE, pos);
      ctx.stroke();
    }

    // 2. Target milestone icon (appearing one at a time in chronological order)
    const nextItem = this.nextMilestone();
    if (this.targetPos && nextItem) {
      this.drawTargetMilestone(ctx, this.targetPos, nextItem.icon, now, palette);
    }

    // 3. Tail (collected milestone icons with continuous smooth zoom-in / zoom-out pulse)
    for (let i = this.snake.length - 1; i >= 1; i--) {
      const seg = this.snake[i];
      const icon = this.collectedIcons[i - 1] ?? 'code';
      this.drawTailSegment(ctx, seg, icon, i - 1, now, palette);
    }

    // 4. Avatar head (evolves visually with every milestone collected)
    if (this.snake.length > 0) {
      this.drawAvatarHead(ctx, this.snake[0], this.collectedCount(), now, palette);
    }

    // 5. Celebration / collection particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawTargetMilestone(
    ctx: CanvasRenderingContext2D,
    pos: GridPoint,
    icon: MilestoneIconType,
    now: number,
    palette: CanvasPalette,
  ): void {
    const cx = (pos.x + 0.5) * CELL_SIZE;
    const cy = (pos.y + 0.5) * CELL_SIZE;
    const pulse = 1 + Math.sin(now * 0.006) * 0.1;

    // Outer breathing halo
    ctx.save();
    ctx.translate(cx, cy);

    const ringRadius = CELL_SIZE * 0.44 * (1 + ((Math.sin(now * 0.004) + 1) * 0.16));
    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.strokeStyle = palette.targetRing;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.scale(pulse, pulse);

    // Rounded badge tile
    this.roundRectPath(ctx, -11.5, -11.5, 23, 23, 7);
    ctx.fillStyle = palette.targetBg;
    ctx.fill();
    ctx.strokeStyle = palette.targetBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    this.drawMilestoneVector(ctx, icon, palette.targetIcon, 1);
    ctx.restore();
  }

  private drawTailSegment(
    ctx: CanvasRenderingContext2D,
    pos: GridPoint,
    icon: MilestoneIconType,
    tailIndex: number,
    now: number,
    palette: CanvasPalette,
  ): void {
    const cx = (pos.x + 0.5) * CELL_SIZE;
    const cy = (pos.y + 0.5) * CELL_SIZE;

    // Smooth continuous zoom-in / zoom-out wave along the tail
    const pulse = 1 + Math.sin(now * 0.0055 - tailIndex * 0.85) * 0.11;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);

    this.roundRectPath(ctx, -11, -11, 22, 22, 7.5);
    ctx.fillStyle = palette.tailBg;
    ctx.fill();
    ctx.strokeStyle = palette.tailBorder;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    this.drawMilestoneVector(ctx, icon, palette.tailIcon, 0.92);
    ctx.restore();
  }

  private drawAvatarHead(
    ctx: CanvasRenderingContext2D,
    pos: GridPoint,
    stage: number,
    now: number,
    palette: CanvasPalette,
  ): void {
    const cx = (pos.x + 0.5) * CELL_SIZE;
    const cy = (pos.y + 0.5) * CELL_SIZE;
    const headColors = palette.stageColors;
    const fill = headColors[Math.min(stage, headColors.length - 1)];

    ctx.save();
    ctx.translate(cx, cy);

    // Stage 3+: soft glowing aura around the avatar
    if (stage >= 3) {
      const auraPulse = 1 + Math.sin(now * 0.0065) * 0.09;
      ctx.beginPath();
      ctx.arc(0, 0, 14.2 * auraPulse, 0, Math.PI * 2);
      ctx.fillStyle = stage >= 5 ? palette.victoryAura : palette.headAura;
      ctx.fill();
    }

    // Stage 4+: subtle rotating orbital dashed ring
    if (stage >= 4) {
      ctx.save();
      ctx.rotate(now * 0.0018);
      ctx.beginPath();
      ctx.arc(0, 0, 13.8, 0, Math.PI * 2);
      ctx.strokeStyle = stage >= 5 ? palette.goldAccent : palette.targetBorder;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.restore();
    }

    // Main minimalist avatar head
    ctx.beginPath();
    ctx.arc(0, 0, 11.4, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = palette.headOutline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Directional eyes
    const lookX = this.direction.x * 2.1;
    const lookY = this.direction.y * 2.1;
    ctx.fillStyle = palette.headEyes;
    ctx.beginPath();
    ctx.arc(-3.2 + lookX * 0.65, -1.3 + lookY * 0.65, 1.55, 0, Math.PI * 2);
    ctx.arc(3.2 + lookX * 0.65, -1.3 + lookY * 0.65, 1.55, 0, Math.PI * 2);
    ctx.fill();

    // Subtle smile
    ctx.beginPath();
    ctx.strokeStyle = palette.headEyes;
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.arc(lookX * 0.35, 1.4 + lookY * 0.35, 3.3, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    // Stage 1+: minimalist dev glasses
    if (stage >= 1) {
      ctx.strokeStyle = palette.headEyes;
      ctx.lineWidth = 1.15;
      ctx.strokeRect(-5.6 + lookX * 0.55, -3.5 + lookY * 0.55, 4.6, 3.8);
      ctx.strokeRect(1.0 + lookX * 0.55, -3.5 + lookY * 0.55, 4.6, 3.8);
      ctx.beginPath();
      ctx.moveTo(-1.0 + lookX * 0.55, -1.6 + lookY * 0.55);
      ctx.lineTo(1.0 + lookX * 0.55, -1.6 + lookY * 0.55);
      ctx.stroke();
    }

    // Stage 2–4: subtle tech/academic crest diamond on top
    if (stage >= 2 && stage < 5) {
      ctx.fillStyle = stage >= 4 ? palette.goldAccent : palette.headEyes;
      ctx.beginPath();
      ctx.moveTo(0, -13.2);
      ctx.lineTo(3.4, -10.5);
      ctx.lineTo(0, -8.3);
      ctx.lineTo(-3.4, -10.5);
      ctx.closePath();
      ctx.fill();
    }

    // Stage 5 (Victory!): golden-petrol crown spark
    if (stage >= 5) {
      ctx.fillStyle = palette.goldAccent;
      ctx.beginPath();
      ctx.moveTo(-5.2, -9.2);
      ctx.lineTo(-3.8, -13.6);
      ctx.lineTo(-1.2, -11.2);
      ctx.lineTo(0, -14.8);
      ctx.lineTo(1.2, -11.2);
      ctx.lineTo(3.8, -13.6);
      ctx.lineTo(5.2, -9.2);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawMilestoneVector(
    ctx: CanvasRenderingContext2D,
    icon: MilestoneIconType,
    color: string,
    scale: number,
  ): void {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (icon) {
      case 'code': {
        // </> symbol (SENAI Systems Development)
        ctx.beginPath();
        ctx.moveTo(-3.5, -3.2);
        ctx.lineTo(-6.8, 0);
        ctx.lineTo(-3.5, 3.2);
        ctx.moveTo(3.5, -3.2);
        ctx.lineTo(6.8, 0);
        ctx.lineTo(3.5, 3.2);
        ctx.moveTo(1.3, -4.2);
        ctx.lineTo(-1.3, 4.2);
        ctx.stroke();
        break;
      }
      case 'cap': {
        // Graduation cap (PUCPR Computer Engineering)
        ctx.beginPath();
        ctx.moveTo(0, -5.2);
        ctx.lineTo(7, -1.5);
        ctx.lineTo(0, 2.2);
        ctx.lineTo(-7, -1.5);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-4.2, 0.2);
        ctx.lineTo(-4.2, 3.6);
        ctx.quadraticCurveTo(0, 6.2, 4.2, 3.6);
        ctx.lineTo(4.2, 0.2);
        ctx.stroke();
        break;
      }
      case 'briefcase': {
        // Briefcase (MPS Informática Software Intern)
        this.roundRectPath(ctx, -6.2, -2.5, 12.4, 8.2, 1.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-2.6, -2.5);
        ctx.lineTo(-2.6, -4.8);
        ctx.lineTo(2.6, -4.8);
        ctx.lineTo(2.6, -2.5);
        ctx.moveTo(-6.2, 0.8);
        ctx.lineTo(6.2, 0.8);
        ctx.stroke();
        break;
      }
      case 'database': {
        // Stacked database cylinder (Britânia / Philco Automation & Data)
        ctx.beginPath();
        ctx.ellipse(0, -3.8, 5.6, 2.2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-5.6, -3.8);
        ctx.lineTo(-5.6, 3.8);
        ctx.ellipse(0, 3.8, 5.6, 2.2, 0, Math.PI, 0, true);
        ctx.lineTo(5.6, -3.8);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.6, 2.1, 0, 0, Math.PI);
        ctx.stroke();
        break;
      }
      case 'globe': {
        // Globe (UTT France Exchange)
        ctx.beginPath();
        ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.9, 6.2, 0, 0, Math.PI * 2);
        ctx.moveTo(-6.2, 0);
        ctx.lineTo(6.2, 0);
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private getPalette(isDark: boolean): CanvasPalette {
    if (isDark) {
      return {
        boardBg: '#09181f',
        gridLine: 'rgba(92, 208, 228, 0.08)',
        targetBg: 'rgba(56, 172, 194, 0.22)',
        targetBorder: '#5cd0e4',
        targetRing: 'rgba(92, 208, 228, 0.42)',
        targetIcon: '#ecf8fa',
        tailBg: 'rgba(20, 91, 112, 0.58)',
        tailBorder: 'rgba(92, 208, 228, 0.5)',
        tailIcon: '#c9f0f7',
        headOutline: '#c8f2f9',
        headEyes: '#06181f',
        headAura: 'rgba(92, 208, 228, 0.22)',
        victoryAura: 'rgba(246, 213, 122, 0.28)',
        goldAccent: '#f6d57a',
        stageColors: ['#2c8ca1', '#38acc2', '#4bc1d6', '#5cd0e4', '#4cd6be', '#62e0c8'],
      };
    }

    return {
      boardBg: '#f1f7f9',
      gridLine: 'rgba(11, 59, 73, 0.08)',
      targetBg: 'rgba(15, 82, 100, 0.13)',
      targetBorder: '#0f5264',
      targetRing: 'rgba(15, 82, 100, 0.34)',
      targetIcon: '#082e39',
      tailBg: 'rgba(15, 82, 100, 0.14)',
      tailBorder: 'rgba(15, 82, 100, 0.42)',
      tailIcon: '#0b3b49',
      headOutline: '#082e39',
      headEyes: '#f5fbfc',
      headAura: 'rgba(20, 106, 128, 0.2)',
      victoryAura: 'rgba(217, 164, 65, 0.28)',
      goldAccent: '#d9a441',
      stageColors: ['#165f73', '#0f5264', '#146a80', '#187c91', '#158a8a', '#0f6d75'],
    };
  }
}

interface CanvasPalette {
  boardBg: string;
  gridLine: string;
  targetBg: string;
  targetBorder: string;
  targetRing: string;
  targetIcon: string;
  tailBg: string;
  tailBorder: string;
  tailIcon: string;
  headOutline: string;
  headEyes: string;
  headAura: string;
  victoryAura: string;
  goldAccent: string;
  stageColors: readonly string[];
}
