<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Blender control

Use `E:\Codex_blender\` when the user asks Codex to control Blender from this project:

- Install/enable the Blender add-on from `E:\Codex_blender\addon\codex_blender_bridge`.
- Send commands with `python E:\Codex_blender\codex_blender.py ping|demo|exec`.
- Generate Blender Python scripts for scene/modeling work, then run them through `python E:\Codex_blender\codex_blender.py exec -f <script>`.
- The bridge listens on `127.0.0.1:8765` by default and executes arbitrary Blender Python, so keep it local unless the user explicitly changes that security boundary.
