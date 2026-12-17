#!/usr/bin/env python3
"""
Convert and sort photos (.HEIC, .JPG, .PNG, .WEBP) and videos (.MOV, .MP4)
from source folders inside `public/` into `public/assets/photos`,
`public/assets/videos`, and `public/assets/thumbnails`, then regenerate
`src/config/memories.ts`.

Usage:
  python scripts/import_media.py
  python scripts/import_media.py "C:/path/to/another/folder"
"""

import re
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image, ImageOps
import pillow_heif

pillow_heif.register_heif_opener()

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
PHOTO_DIR = PUBLIC_DIR / "assets" / "photos"
VIDEO_DIR = PUBLIC_DIR / "assets" / "videos"
THUMB_DIR = PUBLIC_DIR / "assets" / "thumbnails"
MANIFEST_PATH = ROOT / "src" / "config" / "memories.ts"

PHOTO_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
HEIC_EXTS = {".heic", ".heif"}
VIDEO_EXTS = {".mov", ".mp4", ".m4v", ".webm"}
IGNORE_SAMPLE_PHOTOS = {".gitkeep", "i1.png", "i2.png", "i3.png", "i4.png", "i5.png"}


def make_thumbnail(img: Image.Image, thumb_path: Path, max_dim: int = 512) -> None:
    thumb = img.copy()
    thumb.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    thumb.save(thumb_path, format="JPEG", quality=84, optimize=True)


def process_file(f: Path, move_originals: bool = True) -> tuple[str, str]:
    ext = f.suffix.lower()
    stem = f.stem

    try:
        if ext in HEIC_EXTS:
            dest = PHOTO_DIR / f"{stem}.jpg"
            thumb = THUMB_DIR / f"{stem}.jpg"
            with Image.open(f) as raw_img:
                img = ImageOps.exif_transpose(raw_img).convert("RGB")
                if not dest.exists():
                    img.save(dest, format="JPEG", quality=92, optimize=True)
                if not thumb.exists():
                    make_thumbnail(img, thumb)
            if move_originals:
                f.unlink(missing_ok=True)
            return ("heic->jpg", dest.name)

        if ext in PHOTO_EXTS:
            dest = PHOTO_DIR / f.name
            thumb = THUMB_DIR / f"{stem}.jpg"
            if not dest.exists():
                if move_originals:
                    shutil.move(str(f), str(dest))
                else:
                    shutil.copy2(str(f), str(dest))
            elif move_originals:
                f.unlink(missing_ok=True)

            if not thumb.exists():
                with Image.open(dest) as raw_img:
                    img = ImageOps.exif_transpose(raw_img).convert("RGB")
                    make_thumbnail(img, thumb)
            return ("photo", dest.name)

        if ext in VIDEO_EXTS:
            dest = VIDEO_DIR / f"{stem}.mp4"
            poster = THUMB_DIR / f"{stem}.jpg"
            if not dest.exists():
                if ext == ".mp4":
                    if move_originals:
                        shutil.move(str(f), str(dest))
                    else:
                        shutil.copy2(str(f), str(dest))
                else:
                    res = subprocess.run(
                        [
                            "ffmpeg", "-y", "-loglevel", "error",
                            "-i", str(f),
                            "-c:v", "libx264", "-preset", "fast", "-crf", "23",
                            "-pix_fmt", "yuv420p",
                            "-c:a", "aac", "-b:a", "128k",
                            "-movflags", "+faststart",
                            str(dest),
                        ],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.PIPE,
                    )
                    if res.returncode != 0 or not dest.exists():
                        return ("fail", f"{f.name}: ffmpeg mp4 conversion failed")
                    if move_originals:
                        f.unlink(missing_ok=True)
            elif move_originals:
                f.unlink(missing_ok=True)

            if not poster.exists():
                subprocess.run(
                    [
                        "ffmpeg", "-y", "-loglevel", "error",
                        "-ss", "00:00:00.2", "-i", str(dest),
                        "-vf", "scale='min(640,iw)':-2",
                        "-frames:v", "1", "-update", "1", "-q:v", "3",
                        str(poster),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )
            return ("video", dest.name)
    except Exception as exc:
        return ("fail", f"{f.name}: {exc}")

    return ("skip", f.name)


def regenerate_manifest() -> tuple[int, int]:
    photos = sorted(
        [p for p in PHOTO_DIR.iterdir() if p.is_file() and p.name not in IGNORE_SAMPLE_PHOTOS],
        key=lambda p: p.name.lower(),
    )
    videos = sorted(
        [p for p in VIDEO_DIR.iterdir() if p.is_file() and p.name != ".gitkeep"],
        key=lambda p: p.name.lower(),
    )
    thumbs = {p.stem.lower(): p.name for p in THUMB_DIR.iterdir() if p.is_file()}

    lines = []
    for i, p in enumerate(photos, 1):
        t = thumbs.get(p.stem.lower())
        if t:
            lines.append(f"  {{ id: 'p{i}', type: 'photo', src: 'assets/photos/{p.name}', thumb: 'assets/thumbnails/{t}' }},")
        else:
            lines.append(f"  {{ id: 'p{i}', type: 'photo', src: 'assets/photos/{p.name}' }},")

    for i, v in enumerate(videos, 1):
        t = thumbs.get(v.stem.lower())
        if t:
            lines.append(
                f"  {{ id: 'v{i}', type: 'video', src: 'assets/videos/{v.name}', poster: 'assets/thumbnails/{t}', room: 'video-theatre' }},"
            )
        else:
            lines.append(f"  {{ id: 'v{i}', type: 'video', src: 'assets/videos/{v.name}', room: 'video-theatre' }},")

    header = """const base = import.meta.env.BASE_URL
const url = (p?: string) => (p ? base + p.replace(/^\\/+/, '') : undefined)

export type MansionRoom =
  | 'main-gallery'
  | 'memory-corridor'
  | 'special-moments'
  | 'video-theatre'
  | 'final-hall'

export interface Memory {
  id: string
  type: 'photo' | 'video'
  src: string        // full photo, or video file (only loaded when opened)
  thumb?: string     // small optimized image used on the mansion walls
  poster?: string    // video poster used on the mansion walls
  date?: string      // optional, shown only if you provide it
  caption?: string   // optional, shown only if you provide it
  room?: MansionRoom // optional room assignment in the mansion
  featured?: boolean // optional larger / spotlight frame
}

// Add or remove lines here. Paths are relative to /public.
const raw: Memory[] = [
"""
    footer = """
]

export const memories: Memory[] = raw.map((m) => ({ ...m, src: url(m.src) as string, thumb: url(m.thumb), poster: url(m.poster) }))
"""
    MANIFEST_PATH.write_text(header + "\n".join(lines) + footer, encoding="utf-8")
    return len(photos), len(videos)


def main() -> None:
    PHOTO_DIR.mkdir(parents=True, exist_ok=True)
    VIDEO_DIR.mkdir(parents=True, exist_ok=True)
    THUMB_DIR.mkdir(parents=True, exist_ok=True)

    if len(sys.argv) > 1:
        src_dirs = [Path(arg) for arg in sys.argv[1:] if Path(arg).is_dir()]
        move_originals = False
    else:
        src_dirs = [d for d in PUBLIC_DIR.iterdir() if d.is_dir() and d.name != "assets"]
        move_originals = True

    all_files: list[Path] = []
    for d in src_dirs:
        all_files.extend([p for p in d.rglob("*") if p.is_file()])

    # Deduplicate (1), (2) downloads if base file exists with same size
    by_name = {(f.parent, f.name.lower()): f for f in all_files}
    to_process: list[Path] = []
    removed_dups = 0

    for f in all_files:
        m = re.match(r"^(.+)\(\d+\)$", f.stem)
        if m:
            base_name = f"{m.group(1)}{f.suffix}".lower()
            orig = by_name.get((f.parent, base_name))
            if orig and orig.stat().st_size == f.stat().st_size:
                if move_originals:
                    f.unlink(missing_ok=True)
                removed_dups += 1
                continue
        to_process.append(f)

    counts = {"heic->jpg": 0, "photo": 0, "video": 0, "fail": 0, "skip": 0}
    with ThreadPoolExecutor(max_workers=8) as ex:
        futures = [ex.submit(process_file, f, move_originals) for f in to_process]
        for fut in as_completed(futures):
            kind, info = fut.result()
            counts[kind] += 1
            if kind == "fail":
                print(f"[FAIL] {info}")

    if move_originals:
        for d in src_dirs:
            if d.exists() and not any(d.rglob("*")):
                shutil.rmtree(d, ignore_errors=True)

    total_photos, total_videos = regenerate_manifest()
    print(f"Deduplicated: {removed_dups}")
    print(f"Converted HEIC->JPG: {counts['heic->jpg']}, Photos: {counts['photo']}, Videos: {counts['video']}, Failed: {counts['fail']}")
    print(f"Updated src/config/memories.ts -> {total_photos} photos, {total_videos} videos.")


if __name__ == "__main__":
    main()
