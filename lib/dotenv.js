// Parse and render .env-style files. Pure.
//
//   parseDotenv(text) -> { names: [NAME...], values: { NAME: value } }
//   renderExample(names, { values, comment }) -> ".env.example" text

const LINE = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/;

export function parseDotenv(text) {
  const names = [];
  const values = {};
  if (!text || typeof text !== "string") return { names, values };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const m = raw.match(LINE);
    if (!m) continue;
    const name = m[1];
    let value = m[2].trim();
    // Strip surrounding quotes and any trailing inline comment on unquoted values.
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    } else {
      const hash = value.indexOf(" #");
      if (hash !== -1) value = value.slice(0, hash).trim();
    }
    if (!(name in values)) names.push(name);
    values[name] = value;
  }
  return { names, values };
}

// Build a .env.example skeleton. Keeps existing values if provided (useful for
// non-secret defaults); otherwise leaves the value blank.
export function renderExample(names, { values = {}, header = true } = {}) {
  const out = [];
  if (header) out.push("# Environment variables used by this project.", "# Copy to .env and fill in values.", "");
  for (const name of names) {
    const v = values[name];
    out.push(`${name}=${v === undefined ? "" : v}`);
  }
  return out.join("\n") + (names.length ? "\n" : "");
}
