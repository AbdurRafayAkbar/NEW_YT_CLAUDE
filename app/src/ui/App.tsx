import { Preview } from "./Preview";
import { Transport } from "./Transport";
import { Editor } from "./Editor";
import { useStudio } from "../store";

export function App() {
  const project = useStudio((s) => s.project);
  const sub =
    project.template === "quiz"
      ? `quiz engine · ${project.data.length} entries`
      : `physics engine · ${project.tiers.length} tiers`;

  return (
    <div className="app">
      <header>
        <h1>Vertical Reel Studio</h1>
        <span className="sub">{sub}</span>
      </header>
      <main>
        <section className="stage">
          <Preview />
          <Transport />
        </section>
        <aside className="panel">
          <Editor />
        </aside>
      </main>
    </div>
  );
}
