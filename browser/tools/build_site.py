"""Package the browser game for static hosting. No runtime dependencies are needed."""
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "browser"
OUTPUT = ROOT / "dist"


def build():
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    OUTPUT.mkdir()
    for name in ("index.html", "editor.html", "guide.html", "saves.html", "style.css", "editor.css", "document.css", "contributions.txt"):
        shutil.copy2(SOURCE / name, OUTPUT / name)
    for folder, extensions in (("src", {".mjs"}), ("arenas", {".json"}), ("assets", {".png", ".mp3", ".wav"})):
        for source in (SOURCE / folder).rglob("*"):
            if source.is_file() and source.suffix in extensions:
                destination = OUTPUT / source.relative_to(SOURCE)
                destination.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(source, destination)
    (OUTPUT / ".nojekyll").touch()
    files = [path for path in OUTPUT.rglob("*") if path.is_file()]
    print(f"Static site: {OUTPUT} ({len(files)} files, {sum(path.stat().st_size for path in files) / 1048576:.1f} MiB)")


if __name__ == "__main__":
    build()
