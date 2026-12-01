# Scripts

## `translate-content.mjs`

Incremental AI translation of Astro Content Collection Markdown files under `src/content/` from Spanish to English using Google Gemini.

### Setup

1. Get a free API key at https://aistudio.google.com/apikey
2. Copy `.env.example` to `.env` at the project root and fill in `GEMINI_API_KEY`:

```bash
cp .env.example .env
# then edit .env and paste your key
```

The `pnpm translate` scripts load `.env` automatically via Node's native
`--env-file-if-exists` flag — no `dotenv` dependency required.

You can still override on a per-invocation basis from your shell:

```powershell
# PowerShell
$env:GEMINI_API_KEY = "your-key-here"; pnpm translate
```

```bash
# bash / zsh
GEMINI_API_KEY=your-key-here pnpm translate
```

### Eligibility

Only source files with this frontmatter marker are translated:

```yaml
translationStatus: ready
```

English files (`*.en.md`) are never used as translation sources. Existing
English files are skipped when they are newer than their Spanish source.

### Usage

```bash
pnpm translate           # translate ready files that are missing or outdated
pnpm translate:force     # re-translate every ready file
```

Output is written next to each source file as `<slug>.en.md` with `lang: "en"` in the frontmatter. A failed file is reported and causes a non-zero exit code; successful files are written atomically.

The production workflow in `.github/workflows/translate-production.yml` runs
after a published release or manually, then opens a review pull request for
the generated translations. Configure `GEMINI_API_KEY` as a repository secret.

### Customization

- Change the model via `GEMINI_MODEL` (default: `gemini-2.5-flash`).
- The translation prompt lives in `SYSTEM` inside the script — adjust if you want a different tone or stricter glossary.
- The script is provider-agnostic: replace `callLLM()` with any other API (OpenAI, Anthropic, local model) and everything else keeps working.
