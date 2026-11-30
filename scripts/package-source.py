"""Package source only; never archive local credentials, dependencies or Git metadata."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output"
ROOT_FILES = {
    ".gitignore", ".gitattributes", ".editorconfig", ".nvmrc",
    ".prettierrc.json", ".prettierignore", "package.json",
    "package-lock.json", "tsconfig.json", "README.md",
    "START_WEB.cmd", "next.config.ts", "vercel.json",
}
SOURCE_DIRS = {".github", "src", "public", "tests", "scripts", "docs"}
EXCLUDED_DIRS = {
    ".git", "node_modules", ".next", "dist", "out", "release", "coverage",
    "output", ".playwright-cli", "playwright-report", "test-results",
    "__pycache__", ".venv", "venv", "tmp", "temp", ".vercel", ".netlify",
    ".aws", ".ssh", ".idea", ".vscode",
}
EXCLUDED_NAMES = {"AGENTS.md", "next-env.d.ts", ".npmrc", ".DS_Store", "Thumbs.db", "Desktop.ini"}
EXCLUDED_SUFFIXES = {".log", ".tsbuildinfo", ".pyc", ".pyo", ".sqlite", ".db", ".pem", ".key", ".pfx", ".p12"}


def included(relative):
    if relative.name in EXCLUDED_NAMES or relative.suffix.lower() in EXCLUDED_SUFFIXES:
        return False
    if relative.name.startswith(".env") and relative.name != ".env.example":
        return False
    if any(part in EXCLUDED_DIRS for part in relative.parts):
        return False
    return (len(relative.parts) > 1 and relative.parts[0] in SOURCE_DIRS) or str(relative) in ROOT_FILES


def source_files(directory):
    # Prune generated directories before walking, including ignored node_modules trees.
    for path in sorted(directory.iterdir()):
        if path.is_symlink():
            continue
        if path.is_dir():
            if path.name not in EXCLUDED_DIRS and (directory != ROOT or path.name in SOURCE_DIRS):
                yield from source_files(path)
        elif path.is_file() and included(path.relative_to(ROOT)):
            yield path


def main():
    OUTPUT.mkdir(exist_ok=True)
    files = list(source_files(ROOT))
    with ZipFile(OUTPUT / "ranklens-v2-source.zip", "w", ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, Path("ranklens-auditv2") / path.relative_to(ROOT))
    print(f"Source archive: {len(files)} files, output/ranklens-v2-source.zip")
    web = ROOT / "out"
    if (web / "index.html").is_file():
        with ZipFile(OUTPUT / "ranklens-v2-web.zip", "w", ZIP_DEFLATED) as archive:
            for path in sorted(web.rglob("*")):
                if path.is_file():
                    archive.write(path, path.relative_to(web))
        print("Static web archive: output/ranklens-v2-web.zip")


if __name__ == "__main__":
    main()
