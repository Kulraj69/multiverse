# Contributing

Use Node 22 or later. Run `node --test` before opening a pull request; start the lab with `node server.mjs`.

For engine changes, include correctness tests for ties, unusual dimensions and rejected lossy candidates. For UI changes, exercise browser-only, server-thread and fork modes where available, including interrupted runs and unavailable connectors. For research claims, provide seeds, hardware/runtime, baseline, proposal budget and independent holdout results. Preserve negative results. Never present saved sample data as live execution.

Keep changes focused and explain limitations. Do not commit credentials, private data or local state. External provider accounts are optional; the default workflow must work without them.
