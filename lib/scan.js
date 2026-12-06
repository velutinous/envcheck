// Find environment-variable references in source code. Pure — text in, names out.
//
//   findEnvVars(text, lang) -> Set<string>   (variable names referenced)
//   langForPath(path) -> "js" | "py" | "go" | "shell" | null

import path from "node:path";

const EXT_LANG = {
  ".js": "js", ".jsx": "js", ".mjs": "js", ".cjs": "js",
  ".ts": "js", ".tsx": "js", ".mts": "js", ".cts": "js", ".vue": "js", ".svelte": "js", ".astro": "js",
  ".py": "py",
  ".go": "go",
  ".sh": "shell", ".bash": "shell", ".zsh": "shell",
};

export function langForPath(p) {
  return EXT_LANG[path.extname(p).toLowerCase()] || null;
}

const NAME = "[A-Za-z_][A-Za-z0-9_]*";

const PATTERNS = {
  js: [
    new RegExp(`process\\.env\\.(${NAME})`, "g"),
    new RegExp(`process\\.env\\[\\s*["'\`](${NAME})["'\`]\\s*\\]`, "g"),
    new RegExp(`import\\.meta\\.env\\.(${NAME})`, "g"),
    new RegExp(`Deno\\.env\\.get\\(\\s*["'\`](${NAME})["'\`]`, "g"),
  ],
  py: [
    new RegExp(`os\\.environ\\[\\s*["'](${NAME})["']\\s*\\]`, "g"),
    new RegExp(`os\\.environ\\.get\\(\\s*["'](${NAME})["']`, "g"),
    new RegExp(`os\\.getenv\\(\\s*["'](${NAME})["']`, "g"),
  ],
  go: [
    new RegExp(`os\\.Getenv\\(\\s*["'\`](${NAME})["'\`]`, "g"),
    new RegExp(`os\\.LookupEnv\\(\\s*["'\`](${NAME})["'\`]`, "g"),
  ],
  shell: [
    new RegExp(`\\$\\{(${NAME})[}:]`, "g"),
    new RegExp(`\\$(${NAME})\\b`, "g"),
  ],
};

// Shell has many built-in vars we don't want to report as app config.
const SHELL_BUILTINS = new Set([
  "PATH", "HOME", "PWD", "USER", "SHELL", "TERM", "LANG", "LC_ALL", "HOSTNAME",
  "UID", "EUID", "PPID", "IFS", "PS1", "PS2", "RANDOM", "SECONDS", "LINENO",
  "BASH", "BASH_VERSION", "OLDPWD", "SHLVL", "COLUMNS", "LINES", "EDITOR", "TMPDIR",
]);

export function findEnvVars(text, lang) {
  const found = new Set();
  if (!text || typeof text !== "string") return found;
  const patterns = PATTERNS[lang];
  if (!patterns) return found;
  for (const re of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      const name = m[1];
      if (lang === "shell" && SHELL_BUILTINS.has(name)) continue;
      // Numeric positional params like $1 are excluded by NAME requiring a letter/underscore.
      found.add(name);
    }
  }
  return found;
}
