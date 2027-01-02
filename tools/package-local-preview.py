#!/usr/bin/env python3
"""Build a local-only, reproducible static-site preview from tracked files."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

root = Path(__file__).resolve().parent.parent
out = root / "preview-output"
if out.exists():
    shutil.rmtree(out)
site = out / "site"
site.mkdir(parents=True)
revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True).strip()
paths = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode("utf-8").split("\0")
manifest = []
for name in sorted(p for p in paths if p):
    rel = Path(name)
    if rel.parts[0] in {".github", "tools", "tests", "docs"} or name == "README.md" or (rel.suffix.lower() in {".ttf", ".otf", ".woff", ".woff2"} and name not in {"assets/type/golos-text.ttf", "assets/type/lora.ttf", "assets/type/golos-text.woff2", "assets/type/lora.woff2"}):
        continue
    source = root / rel
    if not source.is_file() or source.is_symlink():
        continue
    data = source.read_bytes()
    target = site / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    manifest.append({"path": name, "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
shutil.copyfile(root / "tools" / "local-preview.py", out / "preview.py")
cmd = """@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto python
py -3 preview.py
goto done
:python
where python >nul 2>nul
if errorlevel 1 goto missing
python preview.py
goto done
:missing
echo Python 3 is required. Install it from python.org and try again.
:done
pause
"""
(out / "Start-preview.cmd").write_bytes(cmd.replace("\n","\r\n").encode("ascii"))
(out / "README-RU.txt").write_text(
    "PsevdoGroup — Studio Index\n\n"
    "1. Распакуйте весь архив в отдельную папку.\n"
    "2. Для запуска требуется Python 3.8 или новее.\n"
    "3. Windows: дважды нажмите Start-preview.cmd.\n"
    "   macOS/Linux: python3 preview.py\n"
    "4. Откроется браузер с локальной версией сайта.\n"
    "5. Для остановки нажмите Ctrl+C в окне сервера.\n\n"
    "Сервер слушает только 127.0.0.1, порт выбирается автоматически.\n"
    "Не открывайте site/index.html напрямую: абсолютные ссылки требуют HTTP.\n"
    "Сайт не устанавливается и не публикуется. Внешние ссылки ведут на реальные сайты.\n"
    "Сравнение концепций: после запуска откройте /origins/ в локальном браузере.\n\n"
    "Исходная ревизия: " + revision + "\n", encoding="utf-8")
(out / "manifest.json").write_text(json.dumps({"revision": revision, "files": manifest}, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Packaged {len(manifest)} site files, {sum(m['bytes'] for m in manifest)} bytes from {revision}")
