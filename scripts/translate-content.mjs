#!/usr/bin/env node
/**
 * Incremental AI translation pipeline for Astro Content Collections.
 *
 * Only Markdown files explicitly marked with `translationStatus: ready` are
 * eligible. English files are written next to their Spanish source as
 * `<slug>.en.md`.
 *
 * Usage:
 *   GEMINI_API_KEY=xxx pnpm translate
 *   GEMINI_API_KEY=xxx pnpm translate:force
 */

import { mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const ROOT = join(SCRIPT_DIR, "..");
const CONTENT_DIR = join(ROOT, "src", "content");

const FORCE = process.argv.includes("--force");
const TARGET_LANG = "en";
const SOURCE_LANG = "es";
const API_KEY = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
const MODEL = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

if (!API_KEY) {
  console.error(
    "[translate] GEMINI_API_KEY is required. No files were changed. " +
      "Create one at https://aistudio.google.com/apikey",
  );
  process.exit(1);
}

function parseMarkdown(raw, fileName = "markdown file") {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${fileName}: frontmatter is missing or invalid.`);
  return { frontmatter: match[1], body: match[2] };
}

function getFrontmatterValue(frontmatter, key) {
  const match = frontmatter.match(
    new RegExp(`^${key}:\\s*["']?([^"'\\r\\n]+)["']?\\s*$`, "m"),
  );
  return match?.[1]?.trim();
}

function setFrontmatterKey(frontmatter, key, value) {
  const line = `${key}: ${JSON.stringify(value)}`;
  const keyPattern = new RegExp(`^${key}:.*$`, "m");
  return keyPattern.test(frontmatter)
    ? frontmatter.replace(keyPattern, line)
    : `${line}\n${frontmatter}`;
}

function isReadySource(fileName, frontmatter) {
  return (
    extname(fileName) === ".md" &&
    !fileName.endsWith(`.${TARGET_LANG}.md`) &&
    getFrontmatterValue(frontmatter, "translationStatus") === "ready"
  );
}

async function findMarkdownFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await findMarkdownFiles(entryPath)));
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(entryPath);
    }
  }

  return files;
}

async function callGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        topP: 0.9,
        maxOutputTokens: 8192,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini ${response.status}: ${await response.text()}`);
  }

  const payload = await response.json();
  const output = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!output) throw new Error("Gemini returned an empty response.");
  return output.trim();
}

const SYSTEM_PROMPT = `You are a senior technical translator for a software portfolio.
Translate the Markdown from ${SOURCE_LANG} (Spanish) to ${TARGET_LANG} (English).
Rules:
- Preserve frontmatter keys, types, structure, URLs, dates, slugs, file paths and identifiers.
- Translate only human-readable values such as title, summary, coverAlt, gallery alt/caption and body prose.
- Preserve Markdown headings, lists, code blocks, links, images and blockquotes.
- Keep technology names, proper nouns and product names unchanged.
- Keep a clear, concise and professional engineering tone.
- Output only the complete translated Markdown document. Do not add fences or explanations.`;

async function translateMarkdown(raw, sourcePath) {
  const translated = await callGemini(
    `${SYSTEM_PROMPT}\n\n--- INPUT MARKDOWN START ---\n${raw}\n--- INPUT MARKDOWN END ---`,
  );
  const clean = translated
    .replace(/^```(?:markdown|md)?\s*\n/, "")
    .replace(/\n```\s*$/, "")
    .trim();
  const parsed = parseMarkdown(clean, `Gemini output for ${sourcePath}`);
  if (!parsed.body.trim()) throw new Error(`${sourcePath}: translated body is empty.`);
  return `---\n${setFrontmatterKey(parsed.frontmatter, "lang", TARGET_LANG)}\n---\n${parsed.body}\n`;
}

function targetPathFor(sourcePath) {
  return sourcePath.replace(/\.md$/, `.${TARGET_LANG}.md`);
}

async function isUpToDate(sourcePath, targetPath) {
  if (!existsSync(targetPath)) return false;
  const [source, target] = await Promise.all([stat(sourcePath), stat(targetPath)]);
  return target.mtimeMs >= source.mtimeMs;
}

async function writeAtomically(filePath, contents) {
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, contents, "utf8");
  await rename(temporaryPath, filePath);
}

async function main() {
  if (!existsSync(CONTENT_DIR)) {
    console.log(`[translate] No content directory found: ${CONTENT_DIR}`);
    return;
  }

  const markdownFiles = await findMarkdownFiles(CONTENT_DIR);
  const candidates = [];

  for (const sourcePath of markdownFiles) {
    const raw = await readFile(sourcePath, "utf8");
    const { frontmatter } = parseMarkdown(raw, sourcePath);
    if (isReadySource(sourcePath, frontmatter)) candidates.push({ sourcePath, raw });
  }

  console.log(`[translate] eligible=${candidates.length} model=${MODEL} force=${FORCE}`);

  let translated = 0;
  let skipped = 0;
  const failures = [];

  for (const { sourcePath, raw } of candidates) {
    const targetPath = targetPathFor(sourcePath);
    const displaySource = relative(ROOT, sourcePath).split(sep).join("/");
    const displayTarget = relative(ROOT, targetPath).split(sep).join("/");

    if (!FORCE && (await isUpToDate(sourcePath, targetPath))) {
      console.log(`  · skip  ${displaySource} (translation up-to-date)`);
      skipped++;
      continue;
    }

    try {
      console.log(`  → translate ${displaySource}`);
      const translatedMarkdown = await translateMarkdown(raw, displaySource);
      await mkdir(dirname(targetPath), { recursive: true });
      await writeAtomically(targetPath, translatedMarkdown);
      console.log(`    ✓ wrote ${displayTarget}`);
      translated++;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(displaySource);
      console.error(`    ✗ failed ${displaySource}: ${message}`);
    }
  }

  console.log(
    `[translate] done. translated=${translated} skipped=${skipped} failed=${failures.length}`,
  );

  if (failures.length > 0) {
    console.error(`[translate] failed files: ${failures.join(", ")}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("[translate] fatal:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
