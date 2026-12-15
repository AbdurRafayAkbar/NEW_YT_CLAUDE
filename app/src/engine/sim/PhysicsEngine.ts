import { Application, Container, Graphics, Text, TextStyle } from "pixi.js";
import RAPIER from "@dimforge/rapier2d-compat";
import type { IEngine } from "../IEngine";
import { makeRng } from "../rng";
import { OUTPUT, type SimProject } from "../../schema/sim";

const W = OUTPUT.width;
const H = OUTPUT.height;
const FPS = OUTPUT.fps;
/** Pixels per physics metre. Keeps Rapier in its well-behaved scale range. */
const S = 50;

let rapierReady: Promise<void> | null = null;
/** Rapier's wasm loads once per page; share the init across engines. */
function initRapier(): Promise<void> {
  if (!rapierReady) rapierReady = RAPIER.init();
  return rapierReady;
}

interface Ball {
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  tier: number;
}

/**
 * 2D rigid-body merge sim (V3). Suika-style: equal balls that touch merge into
 * the next tier. Deterministic — seek(t) re-derives state from a fixed-timestep
 * replay, so preview and export match frame-for-frame.
 */
export class PhysicsEngine implements IEngine<SimProject> {
  private project!: SimProject;
  private root = new Container();
  private ballLayer = new Container();
  private world: RAPIER.World | null = null;
  private balls: Ball[] = [];
  private rng: () => number = Math.random;
  private frame = 0;
  private nextSpawnFrame = 0;

  async mount(app: Application, project: SimProject): Promise<void> {
    this.project = project;
    await initRapier();
    app.stage.addChild(this.root);
    this.buildBackground();
    this.root.addChild(this.ballLayer);
    this.buildWorld();
  }

  seek(timeSec: number): void {
    if (!this.world) return;
    const target = Math.max(0, Math.round(timeSec * FPS));
    if (target < this.frame) this.buildWorld(); // rewind = deterministic replay
    while (this.frame < target) this.stepOnce();
    this.render();
  }

  durationSec(): number {
    return this.project.duration;
  }

  dispose(): void {
    this.world?.free();
    this.world = null;
    this.balls = [];
    this.root.destroy({ children: true });
  }

  // ---- world ----------------------------------------------------------

  private buildWorld(): void {
    this.world?.free();
    this.balls = [];
    this.frame = 0;
    this.nextSpawnFrame = 0;
    this.rng = makeRng(this.project.seed);

    const world = new RAPIER.World({ x: 0, y: this.project.gravity / S });
    world.timestep = 1 / FPS;
    this.world = world;

    const addWall = (cx: number, cy: number, hx: number, hy: number, rot = 0) => {
      const desc = RAPIER.RigidBodyDesc.fixed()
        .setTranslation(cx / S, cy / S)
        .setRotation(rot);
      const body = world.createRigidBody(desc);
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(hx / S, hy / S).setRestitution(0.2).setFriction(0.6),
        body,
      );
    };

    const t = 20; // wall half-thickness (px)
    // Vertical side walls of the lower arena.
    addWall(130, H * 0.7, t, H * 0.3);
    addWall(W - 130, H * 0.7, t, H * 0.3);
    // Floor.
    addWall(W / 2, H - t, W / 2, t);
    // Funnel diagonals at the top that feed balls to the centre.
    addWall(60, H * 0.34, 180, t, 0.5);
    addWall(W - 60, H * 0.34, 180, t, -0.5);
  }

  private stepOnce(): void {
    const world = this.world;
    if (!world) return;
    const { spawnInterval, maxBalls } = this.project;
    const spawnFrames = Math.max(1, Math.round(spawnInterval * FPS));

    if (this.frame >= this.nextSpawnFrame && this.balls.length < maxBalls) {
      this.nextSpawnFrame = this.frame + spawnFrames;
      // Seeded drop: tier 0 or 1, x jittered around centre.
      const tier = this.rng() < 0.35 ? 1 : 0;
      const x = W / 2 + (this.rng() - 0.5) * 120;
      this.spawnBall(tier, x, H * 0.12);
    }

    world.step();
    this.frame++;
    this.resolveMerges();
  }

  private spawnBall(tier: number, xPx: number, yPx: number, vx = 0, vy = 0): void {
    const world = this.world!;
    const spec = this.project.tiers[Math.min(tier, this.project.tiers.length - 1)];
    const desc = RAPIER.RigidBodyDesc.dynamic().setTranslation(xPx / S, yPx / S);
    const body = world.createRigidBody(desc);
    body.setLinvel({ x: vx / S, y: vy / S }, true);
    const collider = world.createCollider(
      RAPIER.ColliderDesc.ball(spec.radius / S)
        .setRestitution(0.15)
        .setFriction(0.5)
        .setDensity(1),
      body,
    );
    this.balls.push({ body, collider, tier });
  }

  /** Merge equal-tier balls that overlap. Deterministic index order. */
  private resolveMerges(): void {
    const world = this.world!;
    const lastTier = this.project.tiers.length - 1;
    const removed = new Set<number>();

    for (let i = 0; i < this.balls.length; i++) {
      if (removed.has(i)) continue;
      const a = this.balls[i];
      if (a.tier >= lastTier) continue;
      const ra = this.project.tiers[a.tier].radius / S;
      const pa = a.body.translation();
      for (let j = i + 1; j < this.balls.length; j++) {
        if (removed.has(j)) continue;
        const b = this.balls[j];
        if (b.tier !== a.tier) continue;
        const pb = b.body.translation();
        const dx = pa.x - pb.x;
        const dy = pa.y - pb.y;
        const dist = Math.hypot(dx, dy);
        if (dist < ra * 1.9) {
          // Merge: remove both, spawn next tier at the midpoint.
          const va = a.body.linvel();
          const vb = b.body.linvel();
          const mx = ((pa.x + pb.x) / 2) * S;
          const my = ((pa.y + pb.y) / 2) * S;
          removed.add(i);
          removed.add(j);
          world.removeRigidBody(a.body);
          world.removeRigidBody(b.body);
          this.spawnBall(
            a.tier + 1,
            mx,
            my,
            ((va.x + vb.x) / 2) * S,
            ((va.y + vb.y) / 2) * S,
          );
          break;
        }
      }
    }

    if (removed.size) {
      this.balls = this.balls.filter((_, idx) => !removed.has(idx));
    }
  }

  // ---- rendering ------------------------------------------------------

  private buildBackground(): void {
    const th = this.project.theme;
    const g = new Graphics();
    g.rect(0, 0, W, H).fill(th.bgOuter);
    const cx = W / 2;
    const cy = H * 0.5;
    for (let i = 12; i > 0; i--) {
      g.circle(cx, cy, (i / 12) * W).fill({ color: th.bgInner, alpha: 0.05 });
    }
    this.root.addChild(g);

    // Static wall outlines (neon look).
    const walls = new Graphics();
    const stroke = { color: th.wall, width: 6, alpha: 0.9 } as const;
    walls
      .moveTo(110, H * 0.4).lineTo(110, H).stroke(stroke)
      .moveTo(W - 110, H * 0.4).lineTo(W - 110, H).stroke(stroke)
      .moveTo(0, H * 0.28).lineTo(230, H * 0.44).stroke(stroke)
      .moveTo(W, H * 0.28).lineTo(W - 230, H * 0.44).stroke(stroke);
    this.root.addChild(walls);

    if (th.title) {
      const title = new Text({
        text: th.title,
        style: new TextStyle({ fill: th.text, fontSize: 30, fontWeight: "900", align: "center" }),
      });
      title.anchor.set(0.5, 0);
      title.position.set(W / 2, 40);
      this.root.addChild(title);
    }
  }

  private gfx = new Graphics();

  private render(): void {
    if (!this.ballLayer.children.includes(this.gfx)) {
      this.ballLayer.addChild(this.gfx);
    }
    const g = this.gfx;
    g.clear();
    for (const ball of this.balls) {
      const p = ball.body.translation();
      const spec = this.project.tiers[Math.min(ball.tier, this.project.tiers.length - 1)];
      g.circle(p.x * S, p.y * S, spec.radius)
        .fill(spec.color)
        .stroke({ color: "#ffffff", width: 2, alpha: 0.5 });
    }
  }
}
