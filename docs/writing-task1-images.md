# Supplied Writing Task 1 diagrams

The legacy public Blob store returned 403 for the imported visuals. The catalog now maps exact content-addressed chart names, or a matching source HTML SHA-256 for the supplied import, to an authenticated same-origin image. It never matches by the displayed task number. A known conflicting hash is not replaced. No prompt, submission or database row is updated; generated SVG tasks remain independent.

The registry in `lib/writing-images/registry.json` pins all 52 distinct WebPs (1,758,382 bytes) to Averna's own historical CDI materials revision. Each corresponding supplied HTML file referenced one original available image. All 52 images were compared byte-for-byte with the historical project version. This includes the nonstandard filenames for tests 4, 44, 52 and the chart named `mock4-task1.webp`. No HTML, binary chart, credential or answer is committed here.

## Delivery and optional offline packaging

The server checks the current account, file allowlist and request limits on every call. An optional server-only pack is tried first; otherwise it reads only the pinned project revision, without credentials, redirects or client-controlled targets. Exact byte count and SHA-256 are verified before serving. Successful immutable bytes are reused within a warm instance, with an upper bound of the 52 allowlisted images. Failure does not poison the cache. The browser receives private, non-cacheable WebP responses, not an upstream URL.

No migration, token or prebuild network connection is needed. For deployments where outbound download is restricted, prepare the ignored private pack **in the build workspace before Next builds**, using one of:

- `node scripts/pack-writing-charts.cjs --source="/path/to/CDI/images"` (offline, original supplied files)
- `node scripts/pack-writing-charts.cjs --fetch` (pinned project files)

Add `--check` to either command to verify without writing. The packer validates every file before writing under `content/private-writing-charts/`; keep this directory out of Git and public assets. Next traces it only into the chart route. A local pack is not part of a Git deployment. If both sources are unavailable, the student can retry without leaving the timed editor. No replacement data is invented.

## Verification

Run the writing-images, CDI catalog and imported-recordings tests. Check Writing → Task 1 → Start, expand a diagram and exercise zoom, close and retry. Also check a full Writing attempt and a teacher review. In the absence of authorized test accounts, the isolated tests cover the real practice page and editor with mocked session/database data, not a production session.
