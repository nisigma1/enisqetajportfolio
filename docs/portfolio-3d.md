# 3D portfolio entry

The homepage chooser is separate from the classic portfolio. The classic page remains at `/?view=portfolio`, with the existing canonical URL. The standalone ORIGIN V41 game is served from `/explore-3d/`; its own content and noindex metadata are preserved.

The imported release was built from commit `f8b0a00` in the separate ORIGIN project. To make future content changes, edit that project's source, run its typecheck, and build with `node node_modules/vite/bin/vite.js build --base=/explore-3d/`. Run `node scripts/import-portfolio-3d.mjs <absolute-game-dist-directory>` against a clean destination after moving the previous snapshot aside. The importer relocates runtime paths and does not copy private review archives.
