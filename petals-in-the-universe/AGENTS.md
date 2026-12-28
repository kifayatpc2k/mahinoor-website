<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

Keep chapter metadata in `src/routes/index.tsx`, its interactive shell in `src/components/experience-shell.tsx`, and imported scene documents in `public/scenes/`, so inactive WebGL scenes unload when visitors change chapters.

Keep editable Garden and Flower scene sources in `scene-source/` and their built documents in `public/scenes/`. Before changing any 3D scene, its rendering, or performance, read the `3d-game` skill. Why: scene lifecycle and frame-time limits require 3D-specific checks.

Keep the MAHINOOR experience isolated at `/mahinoor/`, with its route-specific components, stylesheet, and supplied media; the root story must not initialize MAHINOOR. Why: both experiences remain independently loadable.

Keep the supplied Tideglass engine and React adapter under `src/lib/tideglass/`; keep its page and access flow on the independent `/91225/` route. Why: the original scene must remain isolated and directly loadable.
