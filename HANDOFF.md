# OG · Overhead development handoff
29 December 2026 IST. Local Codex (GPT-6 based), branch development/codex. No remote changes, purchases, external artwork or generated media. This is a non-submission branch. No verified Astra checkpoint was available. Keep any later verified competition work independent.

## A · Overhead base
The creator authorized the in-place change. Tag pre-overhead-20261229 (24dafee) contains the previous game and planning sources. Use git archive on that tag for a separate inspection copy, without resetting the working tree. Prior timing does not apply to the current game. Older saves remain untouched. The new browser namespace is og.district.2.

TypeScript, Canvas, Vite, supplied dialogue, audio feedback, portraits, title, settings and clip handling remain in OG. No new dependencies. The overhead world replaces the old runtime and camera. Removed the incompatible training instruction “jump” in S02. No other spoken lines changed.

Verified first pass with npm run build, npm run preview on localhost port 46129, node tests/play.mjs and node tests/recovery.mjs on Chrome 159.0.8154.113. Aven eight-stage route to briefing, three Warden phases and replay passed, 66.189 seconds fast route including startup with dialogue skipped, 57 mean fps. Recovery passed house collision, estate and residential interior, arrows, diagonal movement, camera follow, M map, discovery, combat loss and retry, reload, mouse fire, remap, viewport checks and new game. No browser console errors on passing runs. See qa-output/aven.log and qa-output/district/. The ten-minute target is unmet at this checkpoint.

Pending expansion, updated tests, media manifest and chapter retest. Inputs still unavailable in assets/. Use original temporary geometry only.
