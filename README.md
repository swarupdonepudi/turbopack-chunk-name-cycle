# Turbopack `next build` deadlock: content-hashed chunk paths + mutually-referencing async chunks

This repository accompanies a bug report against Next.js 16.3.1 (Turbopack). It contains a full root-cause analysis with file/line citations into the v16.3.1 source, plus a minimal-reproduction attempt (which does **not** yet trigger the bug at small scale — see "Why this app does not hang" below; the bug reproduces deterministically on a large commercial app, ~24k modules with several hundred `import()` call sites).

## Symptom

`next build` (production, Turbopack) parks forever at `Creating an optimized production build ...` with 0% CPU across the whole process tree. No error, no timeout. `next dev` is unaffected. The same app builds fine with webpack. Reproduces 100% deterministically on the affected app: instrumented builds show **exactly 116 internal turbo-tasks executions** start and never finish, run after run.

## Root cause (from v16.3.1 source)

Three mechanisms combine into an unresolvable await cycle in chunk generation:

1. **A chunk's path depends on its own content.** With `ContentHashing::Direct` (enabled unconditionally for production client chunks in `crates/next-core/src/next_client/context.rs:645`), `BrowserChunkingContext::chunk_path` hashes the chunk's own content to derive its file name (`turbopack/crates/turbopack-browser/src/chunking_context.rs:713-720`), and the chunk passes itself as that asset (`turbopack/crates/turbopack-browser/src/ecmascript/chunk.rs:172`).
2. **A chunk's content depends on other chunks' paths.** Dynamic imports compile to `AsyncLoaderModule` chunk items whose code embeds the target chunk group's file names: `chunk_item_content` awaits `chunks_data` (`turbopack/crates/turbopack-ecmascript/src/async_chunk/module.rs:198`) → `ChunkData::from_assets` → `ChunkData::from_asset`, which awaits `chunk.path()` of the referenced chunks (`turbopack/crates/turbopack-core/src/chunk/data.rs:65`).
3. **turbo-tasks has no await-cycle detection.** A task awaiting an in-progress task parks on its `done_event`; two tasks awaiting each other park forever. The source states the assumption at `turbopack/crates/turbo-tasks-backend/src/backend/mod.rs:1642`: "it shouldn't be possible to have cycles in tasks".

So when the production chunk graph contains a ring in the relation "chunk X contains an async loader whose target chunk group contains chunk Y", every chunk in the ring awaits another ring member's path, transitively awaiting its own — a deterministic deadlock at 0% CPU.

The full 11-edge await chain: `EcmascriptBrowserChunk::path` → `chunk_path` (chunking_context.rs:713) → `Asset::content` of self → `EcmascriptBrowserChunkContent::content/code` (content.rs:141/105) → `item_code_module_ids_and_paths` (code_module_ids_and_paths.rs:57) → `module_factory_with_code_generation_issue` (item.rs:270) → `AsyncLoaderModule::chunk_item_content` with `estimated = false` (item.rs:285-286) → `chunks_data` (async_chunk/module.rs:198) → `ChunkData::from_assets` (data.rs:148) → `ChunkData::from_asset` → `path()` of another chunk (**data.rs:65**, the closing edge).

### The existing guard covers only chunk sizing, not code generation

`content_with_async_module_info` documents that with `estimated: true` implementations "should not invoke other chunking operations that would cause cycles" (`turbopack/crates/turbopack-ecmascript/src/chunk/item.rs:248-256`), and `AsyncLoaderModule` honors it by returning placeholder content (`async_chunk/module.rs:171-185`). But `estimated: true` is only passed during chunking/size estimation (`chunk_type.rs:67`); final code generation calls with `estimated: false` (`item.rs:286`), where the cycle is live.

### Why `next dev` and webpack are unaffected

Content hashing is production-only (`next_client/context.rs:619-648`); the non-hashing path derives names from idents with no content dependency (`chunking_context.rs:707-712`).

## Empirical evidence (large app, instrumented local next-swc builds at v16.3.1)

- Thread inventory at freeze (macOS `sample`, symboled `release-with-debug` build): all 16 tokio workers idle in `park_internal`; no thread executes turbopack code; the runtime waits for wakeups that never come.
- Execution ledger (counters added at the scheduling edges): `scheduled == start_ok == 6,056,684`, `completed == 6,056,568` — **exactly 116 executions never finish**, identical across runs.
- In-flight registry at freeze: the 116 are chunk-generation tasks — `EcmascriptBrowserChunkContent::code`/`content` (15 each), `ChunkingContext::chunk_path` (15), `ChunkData::from_asset`/`from_assets` (12 each), `AsyncLoaderModule::chunk_item_content` (12), `module_factory_with_code_generation_issue` (12), `item_code_module_ids_and_paths` (18), plus manifest/emit ancestors.
- Closure proof: the set of tasks whose `done_event` is awaited forever at freeze time (via the `hanging_detection` feature) is exactly the in-flight 116 — the waiters and the never-finishers are the same set.
- **Intervention proof**: gating out the single `chunk_content_hashing(...)` call in `next_client/context.rs:645` in a local binding makes the same build complete fully: `scheduled == start_ok == completed == 6,451,147`, zero stuck tasks.
- PR #95695's scope_and_block fix was cherry-picked and tested: no effect (expected — different mechanism).

## Why this app does not hang (yet)

Five shapes were tried here, none reproduce at small scale:

1. Two modules mutually `import()`ing each other under one parent — defused by availability info: the loader short-circuits when the target is already available in the parent group (`async_chunk/module.rs:68-85`).
2. 40 sibling modules (each `import()`ed from the page) forming a module-level dynamic-import ring — builds fine.
3. Same, plus shared static libraries to invite chunk merging — builds fine.
4. Same, with extreme merge pressure via `experimental.turbopackChunking` (`minChunkSize: 500000`, `maxChunkCountPerGroup: 2`, `maxMergeChunkSize: 5000000`) — builds fine.
5. The current shape: three pages statically sharing a registry module (placing it in the shared client chunk group — `get_app_client_shared_chunk_group` was among the hardest-awaited tasks in the real freeze) that dynamically dispatches into the 40-module ring, plus the extreme merge settings — builds fine.

The missing ingredient is the chunk-level ring: production chunk merging (`min_chunk_size: 50_000`, `max_merge_chunk_size: 200_000`, `max_chunk_count_per_group: 40`) must place mutually-referencing async loaders into chunks that reach each other — which evidently requires a larger/more entangled graph than this toy app. The affected real app has ~24k modules and several hundred `import()` sites in a registry pattern.

## Layout

- `app/`, `modules/` — the current (attempt 5) shape: reproduction-template scaffold, three pages sharing a dynamic-dispatch registry over a 40-entry mutual dynamic-import ring, shared static libraries, extreme merge settings.
- Build: `npm install && npx next build` (completes today; the bug needs the larger graph shape described above).
