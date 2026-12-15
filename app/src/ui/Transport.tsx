import { useState } from "react";
import { useStudio } from "../store";
import { projectDuration } from "../schema/project";
import { createEngine } from "../engine/factory";
import { exportMp4, exportSupported } from "../export/exporter";

export function Transport() {
  const { project, playing, time, setPlaying, setTime } = useStudio();
  const dur = projectDuration(project);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  async function onExport() {
    if (exporting) return;
    setPlaying(false);
    setExporting(true);
    setProgress(0);
    try {
      const blob = await exportMp4(project, createEngine, (p) =>
        setProgress(Math.round((p.frame / p.total) * 100)),
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project.title.replace(/[^\w.-]+/g, "_")}.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(`Export failed: ${(err as Error).message}`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="transport">
      <button onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
      <input
        type="range"
        min={0}
        max={dur}
        step={1 / 30}
        value={time}
        onChange={(e) => {
          setPlaying(false);
          setTime(Number(e.target.value));
        }}
      />
      <span className="time">
        {time.toFixed(1)} / {dur.toFixed(1)}s
      </span>
      <button onClick={onExport} disabled={exporting || !exportSupported()}>
        {exporting ? `Exporting ${progress}%` : "Export MP4"}
      </button>
    </div>
  );
}
