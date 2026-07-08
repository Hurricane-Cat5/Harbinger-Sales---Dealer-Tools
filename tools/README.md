Put your existing HTML sales tools in this folder (e.g. `tool1.html`,
`tool2.html`), then:

1. Add an entry for each one to `/tools.json` at the project root
   (name, description, url, and whether it should open in a new tab).
2. Optionally add `<script src="/tools/_guard.js"></script>` to the `<head>`
   of each tool file so it also checks for a login session if someone
   bookmarks or shares the direct link.
