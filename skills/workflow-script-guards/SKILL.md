---
name: workflow-script-guards
description: Guards for writing or debugging a Workflow tool script — the args shape at the entry point, guard messages that print what they received, no clock or randomness inside the script, and a syntax check that matches how the harness wraps the body. Load it together with workflow-authoring before writing any workflow script. Triggers: "write a workflow script", "the workflow died at start", 「ワークフローのスクリプトを書く」「ワークフローが即死した」「Workflow の args が undefined」.
---

# Workflow scripts — defend the entry point

- **`args` may arrive as a JSON *string*, not an object.** A `Workflow` call whose `args` looked like
  a literal object has reached the script as a string, so `args.dataFile` was `undefined` and the
  run died in 5 ms. Never trust the shape at the top of a workflow script — accept both:
  ```js
  let A = args || {}
  if (typeof A === 'string') A = JSON.parse(A)   // 壊れていたら throw させる
  if (!A.somethingRequired) throw new Error('… 受け取った args: ' + JSON.stringify(args))
  ```
- **Every guard message prints what it actually received.** A bare "args.X が無い" costs a second
  run to diagnose; echoing `JSON.stringify(args)` makes the cause visible on the first failure.
- **`Date.now()` / `new Date()` / `Math.random()` throw inside workflow scripts** (they would break
  resume). Pass timestamps and cycle labels in through `args`; stamp results after the run returns.
- **Check the syntax before launching, wrapped the way the harness wraps it.** The body runs inside
  an async function, so a top-level `return` is legal there but fails `node --check`. Wrap the body
  in `async function main(){ … }` and run `node --check` on that.
