"""Build a standalone reviewer ZIP from an explicit list of internship files."""
import json
import shutil
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "apps/dashboard"
PACKAGE = ROOT / "releases/Equipment-Health-Review.zip"
FILES = (
    "tsconfig.json", "src/vite-env.d.ts",
    "review/main.tsx", "review/style.css", "review/build.mjs",
    "src/services/equipmentHealth/contract.ts",
    "src/services/equipmentHealth/demoFixture.ts",
    "src/services/equipmentHealth/evaluate.ts",
    "src/services/equipmentHealth/timeline.ts",
    "src/views/EquipmentHealthView.tsx",
    "tests/equipmentHealth.test.ts", "tests/equipmentHealthContract.test.ts",
)


def build(folder):
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("Install Node.js 24 and npm first.")
    for name in FILES:
        dest = folder / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(APP / name, dest)
    # Retain the tested dependency tree. Only expose commands that work in this subset.
    manifest = json.loads((APP / "package.json").read_text(encoding="utf8"))
    scripts = manifest["scripts"]
    manifest["scripts"] = {k: scripts[k] for k in ("test", "lint", "build:review")}
    shutil.copyfile(APP / "package-lock.json", folder / "package-lock.json")
    (folder / "package.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf8")
    for args in (
        ("ci", "--prefer-offline"), ("test",), ("run", "lint"), ("run", "build:review"),
    ):
        subprocess.run([npm, *args], cwd=folder, check=True)
    with ZipFile(folder / PACKAGE.name, "w", compression=ZIP_DEFLATED) as archive:
        archive.write(APP / "review/README.md", "README.md")
        archive.write(ROOT / "docs/Equipment-Health-Brief.pdf", "Equipment-Health-Brief.pdf")
        archive.write(folder / "output/Equipment-Health.html", "Equipment-Health.html")
        for name in (*FILES, "package.json", "package-lock.json"):
            archive.write(folder / name, "source/" + name)
    shutil.copyfile(folder / PACKAGE.name, PACKAGE)
    print(f"Created {PACKAGE}")


if __name__ == "__main__":
    with TemporaryDirectory() as temp:
        build(Path(temp))
