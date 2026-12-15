import {
  Application,
  Container,
  Graphics,
  Text,
  TextStyle,
  Sprite,
  Assets,
} from "pixi.js";
import { gsap } from "gsap";
import type { IEngine } from "../IEngine";
import type { AudioCue, AmbientMusic } from "../audio/sounds";
import { makeRng } from "../rng";
import {
  OUTPUT,
  quizDuration,
  type Entry,
  type QuizProject,
} from "../../schema/quiz";

const W = OUTPUT.width;
const H = OUTPUT.height;

/** Builds a seekable Pixi scene + GSAP timeline from a QuizProject. */
export class QuizEngine implements IEngine<QuizProject> {
  private project!: QuizProject;
  private root = new Container();
  private tl: gsap.core.Timeline | null = null;

  async mount(app: Application, project: QuizProject): Promise<void> {
    this.project = project;
    app.stage.addChild(this.root);

    this.buildBackground();
    this.buildHud();
    const wheel = this.buildWheel();
    const card = this.buildCard();
    const mascot = this.buildMascot();
    const scoreboard = this.buildScoreboard();
    await this.loadCenterImages();

    this.tl = this.buildTimeline({ wheel, card, mascot, scoreboard });
    this.tl.pause(0);
  }

  seek(timeSec: number): void {
    this.tl?.seek(timeSec, false);
  }

  durationSec(): number {
    return quizDuration(this.project);
  }

  /**
   * Deterministic sound-effect cues, timed to the same cursor math as
   * `buildTimeline` / `quizDuration`. Returns [] when audio is disabled.
   */
  audioSettings(): { music: AmbientMusic; musicGain: number } {
    const audio = this.project.audio;
    if (!audio.enabled) return { music: "none", musicGain: 0 };
    return { music: audio.music, musicGain: audio.musicGain };
  }

  audioCues(): AudioCue[] {
    const audio = this.project.audio;
    if (!audio.enabled) return [];
    const { data, timing } = this.project;
    const g = audio.sfxGain;
    const cues: AudioCue[] = [];

    let t = timing.intro;
    for (const entry of data) {
      // Wheel letter highlight.
      cues.push({ t, sound: "swoosh", gain: 0.6 * g });
      t += timing.wheelUpdate;

      // Center swap (image or clue reveal).
      t += timing.centerSwap;

      // Prompt in.
      t += timing.promptIn;

      // Tiles fill one letter at a time; each fills at the END of its slice.
      const letters = entry.answer.length;
      for (let i = 0; i < letters; i++) {
        t += timing.tilePerLetter;
        cues.push({ t, sound: "tick", gain: 0.5 * g });
      }

      // Answer complete + bubble pop.
      cues.push({ t, sound: "ding", gain: 0.7 * g });
      cues.push({ t, sound: "pop", gain: 0.6 * g });
      t += timing.bubblePop;

      // Hold + exit.
      t += timing.hold;
      t += timing.exit;
    }

    // Outro scoreboard.
    cues.push({ t, sound: "fanfare", gain: 0.9 * g });

    return cues;
  }

  dispose(): void {
    this.tl?.kill();
    this.tl = null;
    this.root.destroy({ children: true });
    this.imageTextures.clear();
  }

  // ---- scene builders -------------------------------------------------

  private buildBackground(): void {
    const t = this.project.theme.background;
    const g = new Graphics();
    // Base fill (outer).
    g.rect(0, 0, W, H).fill(t.colorOuter);
    this.root.addChild(g);

    // Radial / spotlight glow via stacked translucent circles (cheap gradient).
    const glow = new Graphics();
    const cx = W / 2;
    const cy = t.type === "spotlight" ? H * 0.32 : H * 0.42;
    const steps = 12;
    for (let i = steps; i > 0; i--) {
      const r = (i / steps) * (t.type === "spotlight" ? W * 0.9 : W * 1.1);
      glow.circle(cx, cy, r).fill({ color: t.colorInner, alpha: 0.08 });
    }
    this.root.addChild(glow);

    if (t.bokeh) {
      const rng = makeRng(this.project.seed);
      const bok = new Graphics();
      for (let i = 0; i < 18; i++) {
        const x = rng() * W;
        const y = rng() * H;
        const r = 10 + rng() * 40;
        bok.circle(x, y, r).fill({ color: "#ffffff", alpha: 0.05 + rng() * 0.06 });
      }
      this.root.addChild(bok);
    }
  }

  private buildHud(): void {
    const { title, theme } = this.project;
    const hud = new Container();

    const titleText = new Text({
      text: title,
      style: new TextStyle({
        fill: theme.text,
        fontSize: 48,
        fontWeight: "900",
        fontFamily: "Arial",
        align: "center",
      }),
    });
    titleText.anchor.set(0.5, 0);
    titleText.position.set(W / 2, 48);
    hud.addChild(titleText);

    const pill = (label: string, x: number) => {
      const c = new Container();
      const txt = new Text({
        text: label,
        style: new TextStyle({ fill: "#ffffff", fontSize: 22, fontWeight: "700" }),
      });
      txt.anchor.set(0.5);
      const padX = 20;
      const bg = new Graphics()
        .roundRect(-txt.width / 2 - padX, -22, txt.width + padX * 2, 44, 22)
        .fill({ color: theme.accent, alpha: 0.9 });
      c.addChild(bg, txt);
      c.position.set(x, 130);
      return c;
    };
    hud.addChild(pill(theme.pills.level, W / 2 - 120));
    hud.addChild(pill(theme.pills.category, W / 2 + 120));

    this.root.addChild(hud);
  }

  private wheelLetters: Text[] = [];
  private wheelCenterText!: Text;
  private wheelCenterSprite!: Sprite;
  private imageTextures = new Map<string, import("pixi.js").Texture>();

  private buildWheel(): Container {
    const { data, theme } = this.project;
    const c = new Container();
    const cx = W / 2;
    const cy = 460;
    const radius = 230;

    const n = Math.max(data.length, 1);
    data.forEach((e, i) => {
      const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * radius;
      const y = cy + Math.sin(ang) * radius;
      const circle = new Graphics().circle(0, 0, 22).fill({ color: "#ffffff", alpha: 0.2 });
      circle.position.set(x, y);
      const letter = new Text({
        text: e.letter,
        style: new TextStyle({ fill: theme.text, fontSize: 24, fontWeight: "700" }),
      });
      letter.anchor.set(0.5);
      letter.position.set(x, y);
      c.addChild(circle, letter);
      this.wheelLetters.push(letter);
    });

    // Center label (V2 wheel label like "STARTS WITH").
    if (theme.wheelLabel) {
      const lbl = new Text({
        text: theme.wheelLabel,
        style: new TextStyle({ fill: theme.text, fontSize: 22, fontWeight: "700" }),
      });
      lbl.anchor.set(0.5);
      lbl.position.set(cx, cy - 70);
      c.addChild(lbl);
    }

    // Center image slot (flag) — hidden until swapped in.
    this.wheelCenterSprite = new Sprite();
    this.wheelCenterSprite.anchor.set(0.5);
    this.wheelCenterSprite.position.set(cx, cy);
    this.wheelCenterSprite.width = 160;
    this.wheelCenterSprite.height = 110;
    this.wheelCenterSprite.visible = false;
    c.addChild(this.wheelCenterSprite);

    // Center clue text slot (V2).
    this.wheelCenterText = new Text({
      text: "",
      style: new TextStyle({
        fill: theme.text,
        fontSize: 30,
        fontWeight: "700",
        align: "center",
        wordWrap: true,
        wordWrapWidth: 300,
      }),
    });
    this.wheelCenterText.anchor.set(0.5);
    this.wheelCenterText.position.set(cx, cy);
    c.addChild(this.wheelCenterText);

    this.root.addChild(c);
    return c;
  }

  private cardPrompt!: Text;
  private cardTiles: Container = new Container();

  private buildCard(): Container {
    const c = new Container();
    c.position.set(0, 820);
    const { theme } = this.project;

    this.cardPrompt = new Text({
      text: "",
      style: new TextStyle({ fill: theme.text, fontSize: 30, fontWeight: "700", align: "center" }),
    });
    this.cardPrompt.anchor.set(0.5, 0);
    this.cardPrompt.position.set(W / 2, 0);
    c.addChild(this.cardPrompt);

    this.cardTiles.position.set(0, 60);
    c.addChild(this.cardTiles);

    this.root.addChild(c);
    return c;
  }

  private bubble!: Container;
  private bubbleText!: Text;

  private buildMascot(): Container {
    const { theme } = this.project;
    const c = new Container();
    c.position.set(0, 1020);

    // Simple placeholder mascot body (circle head + podium) — sprite optional later.
    const body = new Graphics();
    body.roundRect(40, 60, 140, 90, 12).fill({ color: theme.accent, alpha: 0.8 }); // podium
    body.circle(110, 40, 40).fill("#ffe0bd"); // head
    c.addChild(body);

    if (theme.mascot.label) {
      const lbl = new Text({
        text: theme.mascot.label,
        style: new TextStyle({ fill: "#ffffff", fontSize: 20, fontWeight: "700" }),
      });
      lbl.anchor.set(0.5);
      lbl.position.set(110, 105);
      c.addChild(lbl);
    }

    this.bubble = new Container();
    const bg = new Graphics().roundRect(0, 0, 220, 70, 16).fill("#ffffff");
    this.bubbleText = new Text({
      text: "",
      style: new TextStyle({ fill: "#222222", fontSize: 26, fontWeight: "700", align: "center" }),
    });
    this.bubbleText.anchor.set(0.5);
    this.bubbleText.position.set(110, 35);
    this.bubble.addChild(bg, this.bubbleText);
    this.bubble.position.set(220, 10);
    this.bubble.alpha = 0;
    c.addChild(this.bubble);

    this.root.addChild(c);
    return c;
  }

  private buildScoreboard(): Container {
    const { data, theme } = this.project;
    const c = new Container();
    c.alpha = 0;
    c.visible = false;

    const bg = new Graphics().rect(0, 0, W, H).fill({ color: theme.background.colorOuter, alpha: 0.96 });
    c.addChild(bg);

    const title = new Text({
      text: "How many did you get?",
      style: new TextStyle({ fill: theme.text, fontSize: 44, fontWeight: "900", align: "center" }),
    });
    title.anchor.set(0.5, 0);
    title.position.set(W / 2, 70);
    c.addChild(title);

    const score = new Text({
      text: `?/${data.length}`,
      style: new TextStyle({ fill: theme.accent, fontSize: 60, fontWeight: "900" }),
    });
    score.anchor.set(0.5, 0);
    score.position.set(W / 2, 130);
    c.addChild(score);

    // Two-column answer list.
    const colW = W / 2;
    const rowH = 38;
    data.forEach((e, i) => {
      const col = i < Math.ceil(data.length / 2) ? 0 : 1;
      const row = col === 0 ? i : i - Math.ceil(data.length / 2);
      const line = new Text({
        text: `${e.letter}  ${e.answer}`,
        style: new TextStyle({ fill: theme.text, fontSize: 22, fontWeight: "600" }),
      });
      line.position.set(40 + col * colW, 230 + row * rowH);
      c.addChild(line);
    });

    this.root.addChild(c);
    return c;
  }

  private async loadCenterImages(): Promise<void> {
    const paths = this.project.data
      .map((e) => e.image)
      .filter((p): p is string => !!p);
    for (const p of paths) {
      if (this.imageTextures.has(p)) continue;
      try {
        const tex = await Assets.load(p);
        this.imageTextures.set(p, tex);
      } catch {
        // Missing asset: skip; center stays empty for that entry.
      }
    }
  }

  // ---- timeline -------------------------------------------------------

  private buildTimeline(refs: {
    wheel: Container;
    card: Container;
    mascot: Container;
    scoreboard: Container;
  }): gsap.core.Timeline {
    const { data, theme, timing } = this.project;
    const tl = gsap.timeline({ paused: true });

    // Reset-able state objects the timeline drives. We rebuild tile row per entry.
    tl.set({}, {}, timing.intro); // intro gap

    data.forEach((entry, idx) => {
      // Highlight active wheel letter; dim others.
      tl.add(() => this.setActiveLetter(idx), ">");
      tl.to({}, { duration: timing.wheelUpdate });

      // Center swap (image or clue).
      tl.add(() => this.setCenter(entry));
      tl.fromTo(
        theme.centerMode === "image" ? this.wheelCenterSprite : this.wheelCenterText,
        { alpha: 0 },
        { alpha: 1, duration: timing.centerSwap },
      );

      // Prompt.
      tl.add(() => {
        this.cardPrompt.text =
          theme.centerMode === "image" ? `SOMEONE FROM...` : `THE WORD IS...`;
      });
      tl.fromTo(
        this.cardPrompt,
        { alpha: 0, y: 10 },
        { alpha: 1, y: 0, duration: timing.promptIn },
      );

      // Tiles reveal.
      tl.add(() => this.buildTiles(entry));
      const letters = entry.answer.length;
      for (let i = 0; i < letters; i++) {
        tl.to({}, { duration: timing.tilePerLetter, onComplete: () => this.fillTile(i) });
      }

      // Bubble.
      tl.add(() => {
        this.bubbleText.text = entry.bubble ?? "Yes!";
      });
      tl.fromTo(this.bubble, { alpha: 0 }, { alpha: 1, duration: timing.bubblePop });

      // Hold.
      tl.to({}, { duration: timing.hold });

      // Exit: fade center + bubble out.
      tl.to([this.wheelCenterSprite, this.wheelCenterText, this.bubble], {
        alpha: 0,
        duration: timing.exit,
      });
    });

    // Outro scoreboard.
    tl.add(() => {
      refs.scoreboard.visible = true;
    });
    tl.to(refs.scoreboard, { alpha: 1, duration: 0.4 });
    tl.to({}, { duration: Math.max(timing.outro - 0.4, 0) });

    return tl;
  }

  private setActiveLetter(idx: number): void {
    const accent = this.project.theme.accent;
    const text = this.project.theme.text;
    this.wheelLetters.forEach((t, i) => {
      t.style.fill = i === idx ? accent : text;
      t.scale.set(i === idx ? 1.4 : 1);
    });
  }

  private setCenter(entry: Entry): void {
    if (this.project.theme.centerMode === "image") {
      this.wheelCenterText.text = "";
      const tex = entry.image ? this.imageTextures.get(entry.image) : undefined;
      if (tex) {
        this.wheelCenterSprite.texture = tex;
        this.wheelCenterSprite.visible = true;
      } else {
        this.wheelCenterSprite.visible = false;
      }
    } else {
      this.wheelCenterSprite.visible = false;
      this.wheelCenterText.text = entry.clue ?? entry.answer;
    }
  }

  private tileRects: Graphics[] = [];
  private tileChars: Text[] = [];
  private currentAnswer = "";

  private buildTiles(entry: Entry): void {
    this.cardTiles.removeChildren();
    this.tileRects = [];
    this.tileChars = [];
    this.currentAnswer = entry.answer;
    const n = entry.answer.length;
    const size = Math.min(56, Math.floor((W - 80) / n) - 6);
    const gap = 6;
    const totalW = n * size + (n - 1) * gap;
    const startX = (W - totalW) / 2;
    const theme = this.project.theme;

    for (let i = 0; i < n; i++) {
      const x = startX + i * (size + gap);
      const rect = new Graphics()
        .roundRect(x, 0, size, size, 8)
        .fill({ color: "#ffffff", alpha: 0.15 })
        .stroke({ color: theme.text, width: 2, alpha: 0.4 });
      const ch = new Text({
        text: entry.answer[i].toUpperCase(),
        style: new TextStyle({ fill: theme.text, fontSize: size * 0.55, fontWeight: "900" }),
      });
      ch.anchor.set(0.5);
      ch.position.set(x + size / 2, size / 2);
      ch.alpha = 0;
      this.cardTiles.addChild(rect, ch);
      this.tileRects.push(rect);
      this.tileChars.push(ch);
    }
  }

  private fillTile(i: number): void {
    const rect = this.tileRects[i];
    const ch = this.tileChars[i];
    if (!rect || !ch) return;
    const size = Math.min(56, Math.floor((W - 80) / this.currentAnswer.length) - 6);
    const gap = 6;
    const n = this.currentAnswer.length;
    const totalW = n * size + (n - 1) * gap;
    const startX = (W - totalW) / 2;
    const x = startX + i * (size + gap);
    rect.clear().roundRect(x, 0, size, size, 8).fill(this.project.theme.accent);
    ch.alpha = 1;
    ch.style.fill = "#ffffff";
  }
}
