---
name: "lemo-opuscar"
description: "Make a short film entirely in code in a Lemo-Opuscar style. Use when the user asks for a video, film, promo, explainer or animation (영상, 단편, 홍보영상, 애니메이션, 视频, 短片, 动画, 宣传片) in a named style (e.g. Watercolor Brush, Ukiyo-e, Satellite Briefing, Exploded Teardown), a data or teardown explainer from real material, or a film cut from archive footage; when they want a film on their topic but have no style yet; want to adapt, create or reuse their own style; start this skill without a request; or ask which styles exist. Not for plain editing, trimming or converting existing video files."
---

# Lemo-Opuscar

The styles, guides and tools live in the Lemo-Opuscar library (github.com/lemomo-ai/lemo-opuscar). This skill fetches it and hands you over to it. It needs a shell, git, network access, Node 20+, ffmpeg 7+ and Python 3.11+ (or uv).

1. **Get the library.** Run:

   ```sh
   S="${LEMO_OPUSCAR_HOME:-$HOME/lemo-opuscar}/plugin/skills/lemo-opuscar/scripts/setup.sh"
   if [ ! -f "$S" ]; then
     t=$(mktemp -d) &&
     git clone --quiet --depth 1 --filter=blob:none --sparse https://github.com/lemomo-ai/lemo-opuscar.git "$t" &&
     git -C "$t" sparse-checkout set plugin &&
     S="$t/plugin/skills/lemo-opuscar/scripts/setup.sh"
   fi
   sh "$S"
   ```

   It clones or updates the library (default `~/lemo-opuscar`; a clone the user is standing in is used as it is), lists any missing system tools and prints `LIB=<path>` on its last line. From here on the script is `$LIB/plugin/skills/lemo-opuscar/scripts/setup.sh`.
2. **Install the core tools early.** Start `sh "$LIB/plugin/skills/lemo-opuscar/scripts/setup.sh" deps` right away, in the background if you can: it takes a few minutes the first time. Add `deps voice` or `deps music` later, only if the film needs them (`$LIB/TECHNIQUE.md` section 1). Report missing system tools (Node, ffmpeg, Python) in your one round of questions; don't install system software yourself. A style marked ✦ also needs an image generator the user provides (`$LIB/AGENTS.md`, Workflow, Brief). Packages a style needs (its `STYLE.md` lists them) you install yourself, into the project folder.
3. **Follow the library.** Read `$LIB/AGENTS.md` and do what it says, starting with **Start** (the user's own styles in `~/lemo-my-styles/`; when they started the skill without writing anything, the language question first, then the ways in): finding the style or making their own, the one round of questions, the treatment, production and delivery.

What changes in skill mode:

| | |
|---|---|
| Project folder | `<name>/` in the folder the user started from (lowercase letters, digits, hyphens; avoid `#` and `?` in the path). Wherever the guides say `films/<name>/`, read this folder |
| Running tools | from `$LIB`, with the project's absolute path: `cd "$LIB" && node core/render/still.mjs "<project>" 1.5 3` |
| Library files in pages | absolute URLs: `/core/lib.js`, `/node_modules/three/…` (the project is served at `/@film/`) |
| Library files in scripts and `build.sh` | `$LIB/…`, with `LIB=<path>` at the top of `build.sh`; never `../..` |
| Demo source | not downloaded. `sh "$LIB/plugin/skills/lemo-opuscar/scripts/setup.sh" demo <slug>`, only after your `TREATMENT.md` is written, to read its techniques; it is not meant to be rendered. An Edit & Documentary style is the exception: fetch it before the treatment to use the material tools its `STYLE.md` names in `demo/tools/` (`$LIB/AGENTS.md`, "Treatment first") |

Deliver what `$LIB/DIRECTOR.md` section 11 lists, in the project folder, and tell the user where it is.

---

Adapted from [Lemo-Opuscar by Lemomo (LemoLab)](https://github.com/lemomo-ai/lemo-opuscar), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Changed: the setup script is fetched from the repository instead of being bundled, and the description was shortened.