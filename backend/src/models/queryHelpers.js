// Build a parameterized SET clause for PATCH-style updates.
// fields: { columnName: value } — only own enumerable keys are used.
export function buildPatch(fields) {
  const sets = [];
  const values = [];
  for (const [col, val] of Object.entries(fields)) {
    if (val === undefined) continue;
    values.push(val);
    sets.push(`${col}=$${values.length + 1}`); // $1 is reserved for the id
  }
  return { sets, values };
}
