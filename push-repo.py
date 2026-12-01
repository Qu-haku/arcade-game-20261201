#!/usr/bin/env python3
"""Push ~/workspace/makefun/arcade-game to Qu-haku/arcade-game-20261201 via Git Data API.

Creates blobs -> tree -> commit -> ref (first commit, no parents).
Excludes build outputs and coordinator-only files (prompts, logs, API dumps,
inspection PNGs). Verifies the remote tree matches local files.
Usage: python3 push-repo.py [--dry-run]
Prints the commit SHA on success.
"""
import base64
import json
import os
import subprocess
import sys
import tempfile

GH = ["python3", os.path.expanduser("~/workspace/custom-connectors/custom.github/bin/gh_api.py")]
OWNER, REPO = "Qu-haku", "arcade-game-20261201"
ROOT = os.path.expanduser("~/workspace/makefun/arcade-game")
EXCLUDE_TOP = {"out", "out2", ".git", ".verify"}
EXCLUDE_FILES = {
    "requirements.json", "gamedev-skills-review.md", "BUILD-PROMPT.md",
    "launch-sol.sh", "wait-sol.sh", "wait-sol.out", "sol-build-1.log",
    "transcripts.tar.gz",
}
BRANCH = "main"


def gh(method, path, body=None):
    args = GH + [method, path]
    tmp = None
    if body is not None:
        tmp = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
        json.dump(body, tmp)
        tmp.close()
        args.append("@" + tmp.name)
    try:
        r = subprocess.run(args, capture_output=True, text=True, timeout=60)
    finally:
        if tmp:
            os.unlink(tmp.name)
    out = r.stdout.strip()
    try:
        res = json.loads(out)
    except json.JSONDecodeError:
        raise RuntimeError(f"gh {method} {path}: unparsable output: {r.stdout[:500]} {r.stderr[:500]}")
    if res.get("status", 0) >= 300:
        raise RuntimeError(f"gh {method} {path} -> {res.get('status')}: {json.dumps(res.get('body'))[:500]}")
    return res["body"]


def local_files():
    files = {}
    for dirpath, dirnames, filenames in os.walk(ROOT):
        rel_dir = os.path.relpath(dirpath, ROOT)
        if rel_dir.split(os.sep)[0] in EXCLUDE_TOP:
            dirnames[:] = []
            continue
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_TOP]
        for name in filenames:
            rel = os.path.join(rel_dir, name) if rel_dir != "." else name
            rel = rel.replace(os.sep, "/")
            if rel in EXCLUDE_FILES or name.startswith(".capture-"):
                continue
            files[rel] = os.path.join(dirpath, name)
    return files


def get_ref():
    """Return (commit_sha, tree_sha) of main, or None if the repo is empty."""
    try:
        ref = gh("GET", f"/repos/{OWNER}/{REPO}/git/refs/heads/{BRANCH}")
    except RuntimeError as e:
        if "404" in str(e) or "409" in str(e):
            return None
        raise
    commit = gh("GET", f"/repos/{OWNER}/{REPO}/git/commits/{ref['object']['sha']}")
    return ref["object"]["sha"], commit["tree"]["sha"]


def init_via_contents():
    """Empty repos reject git/blobs (409). Seed one file via the Contents API."""
    with open(os.path.join(ROOT, "LICENSE"), "rb") as fh:
        content = base64.b64encode(fh.read()).decode()
    res = gh("PUT", f"/repos/{OWNER}/{REPO}/contents/LICENSE",
             {"message": "init: license", "content": content, "branch": BRANCH})
    sha = res["commit"]["sha"]
    print("init commit", sha)
    commit = gh("GET", f"/repos/{OWNER}/{REPO}/git/commits/{sha}")
    return sha, commit["tree"]["sha"]


def main():
    dry = "--dry-run" in sys.argv
    files = local_files()
    print(f"{len(files)} files to push:")
    for rel in sorted(files):
        print(" ", rel, os.path.getsize(files[rel]), "bytes")
    if dry:
        return 0
    existing = get_ref()
    if existing is None:
        parent_sha, base_tree = init_via_contents()
    else:
        parent_sha, base_tree = existing
    # 1. blobs
    tree_entries = []
    for rel in sorted(files):
        with open(files[rel], "rb") as fh:
            data = fh.read()
        blob = gh("POST", f"/repos/{OWNER}/{REPO}/git/blobs",
                  {"content": base64.b64encode(data).decode(), "encoding": "base64"})
        tree_entries.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        print(f"blob {rel} {blob['sha'][:12]}")
    # 2. tree (based on the init commit's tree)
    tree = gh("POST", f"/repos/{OWNER}/{REPO}/git/trees", {"base_tree": base_tree, "tree": tree_entries})
    print("tree", tree["sha"])
    # 3. commit
    commit = gh("POST", f"/repos/{OWNER}/{REPO}/git/commits",
                {"message": "ORBITBREAKER — original arcade game for make.fun bounty\n\nBuilt by an AI agent (Codex gpt-6.2-sol) in a fresh session after the\ncompetition opened. Curve your shots around a planet's gravity to blast\nwaves of invaders hiding behind it.",
                 "tree": tree["sha"], "parents": [parent_sha]})
    print("commit", commit["sha"])
    # 4. update ref (it exists after the init commit)
    ref = gh("PATCH", f"/repos/{OWNER}/{REPO}/git/refs/heads/{BRANCH}",
             {"sha": commit["sha"], "force": False})
    print("ref", ref["ref"], ref["object"]["sha"])
    # 5. verify tree matches local list
    remote = gh("GET", f"/repos/{OWNER}/{REPO}/git/trees/{tree['sha']}?recursive=1")
    remote_paths = sorted(t["path"] for t in remote["tree"] if t["type"] == "blob")
    local_paths = sorted(files)
    if remote_paths != local_paths:
        raise RuntimeError(f"tree mismatch!\nremote-only: {set(remote_paths)-set(local_paths)}\nlocal-only: {set(local_paths)-set(remote_paths)}")
    print("tree verified: remote matches local file list")
    print("COMMIT_SHA=" + commit["sha"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
