### Link to the code that reproduces this issue

https://github.com/swarupdonepudi/turbopack-chunk-name-cycle

(Analysis + reproduction attempt. Honest caveat up front: the linked toy app does **not** yet trigger the hang at small scale — the trigger needs the production chunk merger to form a chunk-level reference ring, which we have so far only observed on a large commercial app: ~24k modules, several hundred `import()` call sites. The repository README documents three small-scale shapes that do NOT reproduce and why, which localizes the trigger conditions. Everything below is a source-level root-cause analysis of v16.3.1 with file/line citations, validated empirically on the affected app, including by intervention. We can share capped traces privately and run any diagnostic build you want on the reproducing machine.)

### To Reproduce

On the affected app (production build, Turbopack, Next 16.3.1):

1. `next build`
2. Compilation proceeds normally for a few minutes, then parks forever at `Creating an optimized production build ...` — 0% CPU across the whole process tree, indefinitely (we capped runs at 25 minutes; users report leaving it for hours). 100% deterministic on this app; also reproduced on 16.1.0.

### Current vs. Expected behavior

Current: `next build` deadlocks silently at 0% CPU. Expected: the build completes, or fails with an error naming the circular chunk reference.

### Root cause: content-hashed chunk paths + mutually-referencing async chunks = an await cycle turbo-tasks cannot detect

Three mechanisms combine, each fine in isolation:

**1. A chunk's path awaits its own content.** Production client chunking enables `ContentHashing::Direct` unconditionally ([`next_client/context.rs:645`](https://github.com/vercel/next.js/blob/v16.3.1/crates/next-core/src/next_client/context.rs#L645)). `chunk_path` then derives the file name from a hash of the chunk's own content ([`chunking_context.rs:713-720`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-browser/src/chunking_context.rs#L713-L720)), and `EcmascriptBrowserChunk::path` passes the chunk itself as that asset ([`ecmascript/chunk.rs:172`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-browser/src/ecmascript/chunk.rs#L170-L172)).

**2. A chunk's content awaits other chunks' paths.** Each `import()` compiles to an `AsyncLoaderModule` whose generated code embeds the target chunk group's file names: chunk content/code ([`content.rs:141`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-browser/src/ecmascript/content.rs#L141), [`content.rs:105`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-browser/src/ecmascript/content.rs#L105)) → `item_code_module_ids_and_paths` ([`code_module_ids_and_paths.rs:57`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/chunk/code_module_ids_and_paths.rs#L57)) → `module_factory_with_code_generation_issue` → `AsyncLoaderModule::chunk_item_content` with `estimated = false` ([`item.rs:285-286`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/chunk/item.rs#L285-L286)) → `chunks_data` ([`async_chunk/module.rs:198`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/async_chunk/module.rs#L198)) → `ChunkData::from_assets` → `ChunkData::from_asset`, which awaits `chunk.path()` of the referenced chunks — the closing edge, [`data.rs:65`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-core/src/chunk/data.rs#L65).

**3. turbo-tasks assumes task cycles are impossible.** A task awaiting an in-progress task parks on its `done_event`; there is no cycle detection anywhere in turbo-tasks/turbo-tasks-backend. The assumption is stated at [`backend/mod.rs:1642`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbo-tasks-backend/src/backend/mod.rs#L1642): *"it shouldn't be possible to have cycles in tasks"*.

So when the produced chunk graph contains a ring in the relation "chunk X contains an async loader whose target chunk group contains chunk Y" — mutual dynamic imports across merged chunks — every ring member's path transitively awaits itself. Deterministic silent deadlock.

**The existing guard covers sizing but not codegen**: `content_with_async_module_info` documents that `estimated: true` content "should not invoke other chunking operations that would cause cycles" ([`item.rs:248-256`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/chunk/item.rs#L248-L256)), and `AsyncLoaderModule` honors it with placeholder content ([`async_chunk/module.rs:171-185`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/async_chunk/module.rs#L171-L185)). But `estimated: true` is only passed during chunk-size estimation ([`chunk_type.rs:67`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-ecmascript/src/chunk/chunk_type.rs#L67)); final code generation passes `false`, where the cycle is live.

This also explains why `next dev` is unaffected (no content hashing; ident-based names have no content dependency, [`chunking_context.rs:707-712`](https://github.com/vercel/next.js/blob/v16.3.1/turbopack/crates/turbopack-browser/src/chunking_context.rs#L707-L712)) and why webpack builds the same app fine.

### Empirical validation (instrumented local next-swc builds at v16.3.1, darwin-arm64)

- **Thread inventory at freeze** (macOS `sample` of a `release-with-debug` build): all 16 tokio workers idle in `Context::park_internal`; no thread executes any turbopack code; several worker threads carry `block_in_place<ScopeInner::wait>` blocking-task type names (replacement workers), i.e. the runtime is healthy but has nothing runnable — everything awaits `done_event`s.
- **Execution ledger** (counters at the scheduling edges): `scheduled == start_ok == 6,056,684`, `start_declined == 0`, `completed == 6,056,568` — **exactly 116 executions start and never finish**, identical across independent runs (deterministic, not a race).
- **In-flight registry at freeze**: the 116 are precisely the cycle's cast — `EcmascriptBrowserChunkContent::code`/`::content` (15 each), `ChunkingContext::chunk_path` (15), `ChunkData::from_asset` (12) / `from_assets` (12), `AsyncLoaderModule::chunk_item_content` (12), `module_factory_with_code_generation_issue` (12), `item_code_module_ids_and_paths` (18), plus manifest/emit ancestors. Counts fit rings of ~15 chunks with ~12 async-loader edges.
- **Closure proof**: using the `hanging_detection` cargo feature, the set of tasks whose `done_event` is awaited at maximum backoff at freeze time is exactly the 116 in-flight set — the waiters and the never-finishers are the same set.
- **Intervention proof**: gating out the single `chunk_content_hashing(...)` call at `next_client/context.rs:645` in a local binding makes the identical build complete fully — `scheduled == start_ok == completed == 6,451,147`, zero stuck tasks, compilation green.
- **Ruled out**: #95695 (scope_and_block deadlock fix) was cherry-picked onto v16.3.1 and tested — no effect. PriorityRunner accounting was instrumented — clean (`active=0, queue=0` at freeze). Loader-pool IPC, memory pressure, stale caches, tracing overhead: all ruled out earlier with dedicated runs.

Timeline note: the mechanism is latent in v16.1.0 (same hashing, same `data.rs`), where we also observed hangs. The chunk-merging heuristics changed considerably between 16.1 and 16.3 (e.g. #95102 merging at `overlap == 1`), which plausibly changes whether a given app's graph produces the ring shape.

### Possible fix directions (your call, listed for completeness)

- Cycle-aware chunk naming: derive the hash from content with async-chunk path references excluded/normalized, or fall back to ident-based names for chunks participating in a reference cycle.
- Extend the `estimated`-style placeholder to code generation for cycle members (two-pass naming).
- Await-cycle detection in turbo-tasks that fails the build with a diagnostic instead of hanging silently — valuable regardless of the chunk-naming fix, since it converts any future cycle bug from a silent hang into an actionable error.

### Provide environment information

```
Operating System:
  Platform: darwin
  Arch: arm64
  Version: Darwin Kernel Version 24.5.0
  Available memory (MB): 49152
  Available CPU cores: 16
Binaries:
  Node: 24.14.0
  npm: 11.9.0
  Yarn: 3.8.7
  pnpm: 9.12.2
Relevant Packages:
  next: 16.3.1 // Latest available version is detected (16.3.1).
  react: 19.2.8
  react-dom: 19.2.8
Next.js Config:
  output: standalone (affected app); N/A (linked repo)
```

### Which area(s) are affected? (Select all that apply)

Turbopack, Performance

### Which stage(s) are affected? (Select all that apply)

next build (local)

### Additional context

The affected app cannot be shared, but we can: share capped `NEXT_TURBOPACK_TRACING` traces privately (they contain private paths — happy to use the Drive route offered in #92405), run any diagnostic or canary build against the reproducing app, and iterate on a public minimal reproduction with guidance on which merger conditions produce cross-group chunk rings.
