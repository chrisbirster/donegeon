import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, it } from "node:test";

const arbitraryUtility = /(?:^|[\s`'"{])(?:bg|text|border|rounded|shadow|ring|outline|tracking|leading|w|h|min-w|max-w|min-h|max-h|p[trblxy]?|m[trblxy]?|gap|grid-cols|z|inset)-\[[^\]]+\]/g;
const tailwindDirective = /@(?:tailwind|apply|config|plugin)\b/;
const rawColorPatterns = [
  { name: "hex color", pattern: /#[0-9a-fA-F]{3,8}\b/g },
  { name: "rgb/hsl color", pattern: /\b(?:rgb|rgba|hsl|hsla)\s*\(/g },
  { name: "named black/white color", pattern: /(?<![\w-])(?:black|white)(?![\w-])/g },
  { name: "transparent color", pattern: /(?<![\w-])transparent(?![\w-])/g },
  { name: "local color-scheme", pattern: /(?<![\w-])color-scheme\s*:/g },
] as const;

function sourceFiles(root: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(root)) {
    const path = join(root, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      files.push(...sourceFiles(path));
    } else if (/\.(?:ts|tsx|css)$/.test(entry)) {
      files.push(path);
    }
  }
  return files;
}

function lineFor(content: string, index: number): number {
  return content.slice(0, index).split("\n").length;
}

function isStylingSource(file: string, content: string): boolean {
  return file.endsWith(".css") || content.includes("@linaria/core") || content.includes("style=");
}

describe("client styling architecture", () => {
  it("uses descriptive style names in client and marketing source", () => {
    const roots = [join(process.cwd(), "src"), join(process.cwd(), "../marketing/src")];
    const violations: string[] = [];
    for (const root of roots) {
      for (const file of sourceFiles(root)) {
        if (file.endsWith(".css")) continue;
        const content = readFileSync(file, "utf8");
        for (const match of content.matchAll(/\bstyle\d+\b/g)) {
          violations.push(`${relative(process.cwd(), file)}:${lineFor(content, match.index!)}: ${match[0]}`);
        }
      }
    }
    assert.deepEqual(violations, [], `Use names that describe each style:\n${violations.join("\n")}`);
  });

  it("detects literal colors without flagging CSS variable and media names", () => {
    for (const { pattern } of rawColorPatterns.slice(2)) {
      pattern.lastIndex = 0;
      assert.equal(pattern.test("var(--color-white) var(--color-black) var(--color-transparent) (prefers-color-scheme: dark)"), false);
    }
    assert.match("background: white;", rawColorPatterns[2].pattern);
    assert.match("background: transparent;", rawColorPatterns[3].pattern);
    assert.match("color-scheme: dark;", rawColorPatterns[4].pattern);
  });
  it("does not ship Tailwind arbitrary utility classes or directives in runtime source", () => {
    const root = join(process.cwd(), "src");
    const violations: string[] = [];

    for (const file of sourceFiles(root)) {
      const content = readFileSync(file, "utf8");
      const display = relative(process.cwd(), file);
      for (const match of content.matchAll(arbitraryUtility)) {
        violations.push(`${display}:${lineFor(content, match.index!)}: ${match[0].trim()}`);
      }
      if (tailwindDirective.test(content)) {
        violations.push(`${display}: contains a Tailwind directive`);
      }
    }

    assert.deepEqual(
      violations,
      [],
      `Runtime styling must stay semantic Linaria/WyW:\n${violations.join("\n")}`,
    );
  });

  it("centralizes every raw client color in src/theme.css", () => {
    const root = join(process.cwd(), "src");
    const themeFile = join(root, "theme.css");
    const violations: string[] = [];

    for (const file of sourceFiles(root)) {
      if (file === themeFile) continue;
      const content = readFileSync(file, "utf8");
      if (!isStylingSource(file, content)) continue;
      const display = relative(process.cwd(), file);

      for (const { name, pattern } of rawColorPatterns) {
        pattern.lastIndex = 0;
        for (const match of content.matchAll(pattern)) {
          violations.push(`${display}:${lineFor(content, match.index!)}: ${name} (${match[0]})`);
        }
      }
    }

    assert.deepEqual(
      violations,
      [],
      `Raw colors belong only in src/theme.css; components must use semantic CSS variables:\n${violations.join("\n")}`,
    );
  });

  it("defines explicit dark and light theme palettes", () => {
    const theme = readFileSync(join(process.cwd(), "src", "theme.css"), "utf8");
    assert.match(theme, /--theme-bg-base-dark:/);
    assert.match(theme, /--theme-bg-base-light:/);
    assert.match(theme, /:root\[data-theme="dark"\]/);
    assert.match(theme, /:root\[data-theme="light"\]/);
  });

  it("does not depend on Tailwind packages in the client workspace", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
    const forbidden = Object.keys(dependencies).filter(
      (name) => name === "tailwindcss" || name.startsWith("@tailwindcss/"),
    );
    assert.deepEqual(forbidden, []);
  });
});
