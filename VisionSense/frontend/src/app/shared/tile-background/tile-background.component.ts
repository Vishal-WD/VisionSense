import {
  Component, ElementRef, ViewChild,
  AfterViewInit, OnDestroy, NgZone
} from '@angular/core';

interface Tile {
  x: number; y: number; w: number; h: number;
  baseHue: number; brightness: number; targetBrightness: number;
  phase: number; flipAngle: number; glowIntensity: number;
}

interface Particle {
  x: number; y: number; vx: number; vy: number;
  size: number; alpha: number; hue: number; life: number; maxLife: number;
}

@Component({
  selector: 'app-tile-bg',
  standalone: true,
  template: `<canvas #canvas></canvas>`,
  styles: [`
    :host {
      display: block;
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
  `]
})
export class TileBackgroundComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;
  private animId = 0;
  private tiles: Tile[] = [];
  private particles: Particle[] = [];
  private cols = 0;
  private rows = 0;
  private tileSize = 0;
  private gap = 4;
  private time = 0;
  private resizeObserver!: ResizeObserver;

  // Orient Bell palette (HSL)
  private readonly GREEN_H = 140;
  private readonly GOLD_H = 43;
  private readonly ORANGE_H = 22;

  constructor(private ngZone: NgZone) {}

  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.setupCanvas();

    this.resizeObserver = new ResizeObserver(() => this.setupCanvas());
    this.resizeObserver.observe(canvas.parentElement!);

    this.ngZone.runOutsideAngular(() => this.animate());
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animId);
    this.resizeObserver?.disconnect();
  }

  private setupCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement!.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Calculate tile grid
    this.tileSize = Math.max(35, Math.min(55, rect.width / 28));
    this.cols = Math.ceil(rect.width / (this.tileSize + this.gap)) + 2;
    this.rows = Math.ceil(rect.height / (this.tileSize + this.gap)) + 2;

    this.tiles = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        this.tiles.push({
          x: col * (this.tileSize + this.gap) - this.tileSize,
          y: row * (this.tileSize + this.gap) - this.tileSize,
          w: this.tileSize,
          h: this.tileSize,
          baseHue: Math.random() > 0.5 ? this.GREEN_H : this.GOLD_H,
          brightness: 96 + Math.random() * 3,
          targetBrightness: 96 + Math.random() * 3,
          phase: Math.random() * Math.PI * 2,
          flipAngle: 0,
          glowIntensity: 0,
        });
      }
    }
  }

  private animate = (): void => {
    this.time += 0.008;
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(this.animate);
  };

  private update(): void {
    const canvas = this.canvasRef.nativeElement;
    const W = canvas.width / (window.devicePixelRatio || 1);
    const H = canvas.height / (window.devicePixelRatio || 1);

    // === Color wave ripples ===
    const waveCount = 3;
    for (const tile of this.tiles) {
      const cx = tile.x + tile.w / 2;
      const cy = tile.y + tile.h / 2;

      let totalWave = 0;

      // Wave 1: diagonal sweep (top-left → bottom-right)
      const d1 = (cx + cy) * 0.004 - this.time * 1.8;
      totalWave += Math.sin(d1) * 0.5 + 0.5;

      // Wave 2: radial pulse from center
      const dx = cx - W / 2, dy = cy - H / 2;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const d2 = dist * 0.008 - this.time * 2.2;
      totalWave += (Math.sin(d2) * 0.5 + 0.5) * 0.7;

      // Wave 3: horizontal sweep
      const d3 = cx * 0.006 - this.time * 1.5 + 2;
      totalWave += (Math.sin(d3) * 0.5 + 0.5) * 0.5;

      totalWave /= waveCount;

      // Smoothly transition brightness
      const targetBr = 92 - totalWave * 25; // Ranges from 92 (light) to 67 (vivid color)
      tile.targetBrightness = targetBr;
      tile.brightness += (tile.targetBrightness - tile.brightness) * 0.08;

      // Cycle hue based on wave position
      const hueBlend = Math.sin(this.time * 0.5 + tile.phase) * 0.5 + 0.5;
      tile.baseHue = this.GREEN_H + (this.GOLD_H - this.GREEN_H) * hueBlend;

      // Glow on intense tiles
      tile.glowIntensity += ((totalWave > 0.65 ? totalWave * 0.6 : 0) - tile.glowIntensity) * 0.05;

      // Subtle flip effect for tiles hit by wave peak
      if (totalWave > 0.75) {
        tile.flipAngle += (15 - tile.flipAngle) * 0.03;
      } else {
        tile.flipAngle += (0 - tile.flipAngle) * 0.05;
      }
    }

    // === Particles ===
    // Spawn new particles
    if (Math.random() < 0.3) {
      this.particles.push({
        x: Math.random() * W,
        y: H + 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.5 - Math.random() * 1.5,
        size: 1.5 + Math.random() * 3,
        alpha: 0,
        hue: Math.random() > 0.5 ? this.GREEN_H : this.GOLD_H,
        life: 0,
        maxLife: 200 + Math.random() * 300,
      });
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life++;
      p.x += p.vx + Math.sin(this.time * 2 + p.life * 0.02) * 0.3;
      p.y += p.vy;
      p.vx *= 0.998;

      const lifeRatio = p.life / p.maxLife;
      if (lifeRatio < 0.1) p.alpha = lifeRatio * 10;
      else if (lifeRatio > 0.7) p.alpha = (1 - lifeRatio) / 0.3;
      else p.alpha = 1;   

      p.alpha *= 0.5;

      if (p.life > p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    // Cap particles
    if (this.particles.length > 80) {
      this.particles.splice(0, this.particles.length - 80);
    }
  }

  private draw(): void {
    const canvas = this.canvasRef.nativeElement;
    const W = canvas.width / (window.devicePixelRatio || 1);
    const H = canvas.height / (window.devicePixelRatio || 1);
    const ctx = this.ctx;

    // Clear with base gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#fefefe');
    bg.addColorStop(0.3, '#f9fbf9');
    bg.addColorStop(0.5, '#fefcf3');
    bg.addColorStop(0.7, '#f5faf5');
    bg.addColorStop(1, '#fefefe');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Draw tiles
    for (const tile of this.tiles) {
      const sat = Math.max(15, 70 - tile.brightness * 0.5);
      const alpha = Math.max(0.03, (100 - tile.brightness) / 100 * 0.65);

      ctx.save();

      // Apply subtle flip transform
      if (tile.flipAngle > 0.5) {
        const cx = tile.x + tile.w / 2;
        const cy = tile.y + tile.h / 2;
        ctx.translate(cx, cy);
        ctx.rotate((tile.flipAngle * Math.PI) / 180);
        ctx.translate(-cx, -cy);
      }

      // Glow effect
      if (tile.glowIntensity > 0.05) {
        ctx.shadowColor = `hsla(${tile.baseHue}, 80%, 50%, ${tile.glowIntensity * 0.4})`;
        ctx.shadowBlur = 20 * tile.glowIntensity;
      }

      // Draw tile
      const radius = this.tileSize * 0.2;
      ctx.fillStyle = `hsla(${tile.baseHue}, ${sat}%, ${tile.brightness}%, ${alpha})`;
      ctx.beginPath();
      ctx.roundRect(tile.x, tile.y, tile.w, tile.h, radius);
      ctx.fill();

      // Tile border
      ctx.strokeStyle = `hsla(${tile.baseHue}, ${sat}%, ${tile.brightness - 10}%, ${alpha * 0.5})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();

      // Inner highlight on vivid tiles
      if (tile.brightness < 82) {
        ctx.fillStyle = `hsla(${tile.baseHue}, 90%, 98%, ${(82 - tile.brightness) * 0.008})`;
        const inset = tile.w * 0.15;
        ctx.beginPath();
        ctx.roundRect(tile.x + inset, tile.y + inset, tile.w - inset * 2, tile.h * 0.35, radius * 0.5);
        ctx.fill();
      }

      ctx.restore();
    }

    // Draw shimmer beam
    const shimmerX = ((this.time * 0.15) % 1.6 - 0.3) * W;
    const shimmerGrad = ctx.createLinearGradient(shimmerX - 80, 0, shimmerX + 80, 0);
    shimmerGrad.addColorStop(0, 'rgba(255,255,255,0)');
    shimmerGrad.addColorStop(0.4, 'rgba(196,155,0,0.04)');
    shimmerGrad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
    shimmerGrad.addColorStop(0.6, 'rgba(40,136,64,0.04)');
    shimmerGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = shimmerGrad;
    ctx.fillRect(shimmerX - 80, 0, 160, H);

    // Draw particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;

      // Glow
      ctx.shadowColor = `hsla(${p.hue}, 70%, 50%, 0.6)`;
      ctx.shadowBlur = 8;

      ctx.fillStyle = `hsla(${p.hue}, 65%, 60%, 1)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();

      // Bright center
      ctx.fillStyle = `hsla(${p.hue}, 30%, 90%, 0.8)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Soft vignette overlay
    const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.2, W / 2, H / 2, W * 0.8);
    vg.addColorStop(0, 'rgba(255,255,255,0)');
    vg.addColorStop(1, 'rgba(255,255,255,0.3)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }
}
