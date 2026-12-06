// Compare the env vars used in code against those documented in .env.example.
// Pure.
//
//   compareEnv(usedSet, documentedNames) ->
//     { used, documented, missing, unused, ok }
//
//   missing   = used in code but NOT documented  (the important one)
//   unused    = documented but NOT used in code  (possibly stale)

export function compareEnv(usedSet, documentedNames) {
  const used = [...usedSet].sort();
  const documented = [...new Set(documentedNames)].sort();
  const docSet = new Set(documented);
  const missing = used.filter((n) => !docSet.has(n));
  const unused = documented.filter((n) => !usedSet.has(n));
  return { used, documented, missing, unused, ok: missing.length === 0 };
}
