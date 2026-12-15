import { useRef } from "react";
import { useStudio } from "../store";
import type { Entry, QuizProject } from "../schema/quiz";
import type { SimProject } from "../schema/sim";
import { ProjectSchema, type AnyProject } from "../schema/project";
import { PROJECT_PRESETS, THEME_PRESETS } from "../io/presets";

/** Side-panel editor: presets, save/load, then template-specific fields. */
export function Editor() {
  const project = useStudio((s) => s.project);
  const setProject = useStudio((s) => s.setProject);
  const fileRef = useRef<HTMLInputElement>(null);

  const saveJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.title.replace(/\s+/g, "_") || "project"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = ProjectSchema.parse(JSON.parse(String(reader.result)));
        setProject(parsed);
      } catch (err) {
        alert(`Invalid project file:\n${(err as Error).message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="editor">
      <section>
        <h3>Preset</h3>
        <select
          value=""
          onChange={(e) => {
            const preset = PROJECT_PRESETS[e.target.value];
            if (preset) setProject(structuredClone(preset));
          }}
        >
          <option value="">Load a preset…</option>
          {Object.keys(PROJECT_PRESETS).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <div className="btns">
          <button onClick={saveJson}>Save JSON</button>
          <button onClick={() => fileRef.current?.click()}>Load JSON</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) loadJson(f);
              e.target.value = "";
            }}
          />
        </div>
      </section>

      {project.template === "quiz" ? (
        <QuizFields project={project} onChange={setProject} />
      ) : (
        <SimFields project={project} onChange={setProject} />
      )}
    </div>
  );
}

// ---- quiz ------------------------------------------------------------

function QuizFields({
  project,
  onChange,
}: {
  project: QuizProject;
  onChange: (p: AnyProject) => void;
}) {
  const patch = (p: Partial<QuizProject>) => onChange({ ...project, ...p });

  const patchEntry = (i: number, e: Partial<Entry>) =>
    patch({ data: project.data.map((d, j) => (j === i ? { ...d, ...e } : d)) });

  const addEntry = () =>
    patch({
      data: [
        ...project.data,
        {
          letter: String.fromCharCode(65 + (project.data.length % 26)),
          answer: "ANSWER",
          clue: "A clue",
          bubble: "Yes!",
        },
      ],
    });

  const removeEntry = (i: number) => {
    if (project.data.length <= 1) return;
    patch({ data: project.data.filter((_, j) => j !== i) });
  };

  const t = project.timing;
  const timingRow = (
    key: keyof typeof t,
    label: string,
    min: number,
    max: number,
    step: number,
  ) => (
    <label className="row" key={key}>
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={t[key]}
        onChange={(e) => patch({ timing: { ...t, [key]: Number(e.target.value) } })}
      />
      <code>{t[key].toFixed(2)}</code>
    </label>
  );

  return (
    <>
      <section>
        <h3>Project</h3>
        <label className="row">
          <span>Title</span>
          <input value={project.title} onChange={(e) => patch({ title: e.target.value })} />
        </label>
        <label className="row">
          <span>Seed</span>
          <input
            type="number"
            value={project.seed}
            onChange={(e) => patch({ seed: Math.trunc(Number(e.target.value)) || 0 })}
          />
        </label>
      </section>

      <section>
        <h3>Theme</h3>
        <select
          value={project.theme.id}
          onChange={(e) => {
            const theme = THEME_PRESETS[e.target.value];
            if (theme) patch({ theme: structuredClone(theme) });
          }}
        >
          {Object.keys(THEME_PRESETS).map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <label className="row">
          <span>Accent</span>
          <input
            type="color"
            value={project.theme.accent}
            onChange={(e) => patch({ theme: { ...project.theme, accent: e.target.value } })}
          />
        </label>
        <label className="row">
          <span>BG inner</span>
          <input
            type="color"
            value={project.theme.background.colorInner}
            onChange={(e) =>
              patch({
                theme: {
                  ...project.theme,
                  background: { ...project.theme.background, colorInner: e.target.value },
                },
              })
            }
          />
        </label>
        <label className="row">
          <span>BG outer</span>
          <input
            type="color"
            value={project.theme.background.colorOuter}
            onChange={(e) =>
              patch({
                theme: {
                  ...project.theme,
                  background: { ...project.theme.background, colorOuter: e.target.value },
                },
              })
            }
          />
        </label>
        <label className="row">
          <span>Center</span>
          <select
            value={project.theme.centerMode}
            onChange={(e) =>
              patch({
                theme: { ...project.theme, centerMode: e.target.value as "image" | "clue" },
              })
            }
          >
            <option value="clue">clue text</option>
            <option value="image">image</option>
          </select>
        </label>
      </section>

      <section>
        <h3>Timing (s)</h3>
        {timingRow("intro", "Intro", 0, 3, 0.1)}
        {timingRow("wheelUpdate", "Wheel", 0.1, 1.5, 0.05)}
        {timingRow("centerSwap", "Center", 0.1, 1.5, 0.05)}
        {timingRow("promptIn", "Prompt", 0.1, 1.5, 0.05)}
        {timingRow("tilePerLetter", "Tile/letter", 0.02, 0.4, 0.01)}
        {timingRow("bubblePop", "Bubble", 0.1, 1.5, 0.05)}
        {timingRow("hold", "Hold", 0.5, 4, 0.1)}
        {timingRow("exit", "Exit", 0.1, 1.5, 0.05)}
        {timingRow("outro", "Outro", 0.5, 6, 0.1)}
      </section>

      <section>
        <h3>
          Entries ({project.data.length}){" "}
          <button className="small" onClick={addEntry}>
            + add
          </button>
        </h3>
        <div className="entries">
          {project.data.map((e, i) => (
            <div className="entry" key={i}>
              <div className="entry-head">
                <input
                  className="letter"
                  value={e.letter}
                  maxLength={2}
                  onChange={(ev) => patchEntry(i, { letter: ev.target.value.toUpperCase() })}
                />
                <input
                  className="answer"
                  value={e.answer}
                  onChange={(ev) => patchEntry(i, { answer: ev.target.value.toUpperCase() })}
                />
                <button className="small danger" onClick={() => removeEntry(i)}>
                  ×
                </button>
              </div>
              <input
                className="clue"
                placeholder="clue"
                value={e.clue ?? ""}
                onChange={(ev) => patchEntry(i, { clue: ev.target.value })}
              />
              <input
                className="clue"
                placeholder="bubble phrase"
                value={e.bubble ?? ""}
                onChange={(ev) => patchEntry(i, { bubble: ev.target.value })}
              />
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

// ---- sim -------------------------------------------------------------

function SimFields({
  project,
  onChange,
}: {
  project: SimProject;
  onChange: (p: AnyProject) => void;
}) {
  const patch = (p: Partial<SimProject>) => onChange({ ...project, ...p });

  const numRow = (
    key: "duration" | "gravity" | "spawnInterval" | "maxBalls",
    label: string,
    min: number,
    max: number,
    step: number,
  ) => (
    <label className="row" key={key}>
      <span>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={project[key]}
        onChange={(e) => patch({ [key]: Number(e.target.value) } as Partial<SimProject>)}
      />
      <code>{project[key]}</code>
    </label>
  );

  return (
    <>
      <section>
        <h3>Project</h3>
        <label className="row">
          <span>Title</span>
          <input value={project.title} onChange={(e) => patch({ title: e.target.value })} />
        </label>
        <label className="row">
          <span>Seed</span>
          <input
            type="number"
            value={project.seed}
            onChange={(e) => patch({ seed: Math.trunc(Number(e.target.value)) || 0 })}
          />
        </label>
      </section>

      <section>
        <h3>Simulation</h3>
        {numRow("duration", "Duration", 4, 40, 1)}
        {numRow("gravity", "Gravity", 400, 4000, 50)}
        {numRow("spawnInterval", "Spawn gap", 0.1, 2, 0.05)}
        {numRow("maxBalls", "Max balls", 10, 120, 1)}
      </section>

      <section>
        <h3>Theme</h3>
        <label className="row">
          <span>BG inner</span>
          <input
            type="color"
            value={project.theme.bgInner}
            onChange={(e) => patch({ theme: { ...project.theme, bgInner: e.target.value } })}
          />
        </label>
        <label className="row">
          <span>BG outer</span>
          <input
            type="color"
            value={project.theme.bgOuter}
            onChange={(e) => patch({ theme: { ...project.theme, bgOuter: e.target.value } })}
          />
        </label>
        <label className="row">
          <span>Wall</span>
          <input
            type="color"
            value={project.theme.wall}
            onChange={(e) => patch({ theme: { ...project.theme, wall: e.target.value } })}
          />
        </label>
      </section>

      <section>
        <h3>Tiers ({project.tiers.length})</h3>
        <div className="entries">
          {project.tiers.map((tier, i) => (
            <div className="entry" key={i}>
              <div className="entry-head">
                <input
                  type="color"
                  value={tier.color}
                  onChange={(e) =>
                    patch({
                      tiers: project.tiers.map((x, j) =>
                        j === i ? { ...x, color: e.target.value } : x,
                      ),
                    })
                  }
                />
                <input
                  className="answer"
                  type="number"
                  value={tier.radius}
                  onChange={(e) =>
                    patch({
                      tiers: project.tiers.map((x, j) =>
                        j === i ? { ...x, radius: Number(e.target.value) || 1 } : x,
                      ),
                    })
                  }
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
