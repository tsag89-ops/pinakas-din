# Πίνακας DIN
Static Greek-language DIN rail editor, virtual AC/DC simulation, materials lists and solar/battery estimates. No build step, backend, login, telemetry or project database.

## Publish with GitHub Pages
1. Create a new GitHub repository (suggested name: `pinakas-din`). If you want public source, create it as **Public**. Unzip this package and upload the extracted files and folders to the root of `main`, keeping the `docs` folder. Do not upload your own project backups.
2. In **Settings → Pages**, choose **Deploy from a branch → main → /docs**, then **Save**. Open the URL GitHub shows after it builds. Keep the final URL stable because moving to another site or path does not move the saved projects.
3. Test two separate browser profiles: save a project in A, reload A to check it persists, and confirm B starts blank. If moving from the original private app, export a JSON backup there and import it here manually.

## Local development
From the extracted repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open `http://127.0.0.1:8000/`. Do not open index.html as a file: modules and catalog loading need HTTP. Run `node --test tests/*.mjs` (Node.js 22+ recommended).

## Privacy and limitations
Projects, wiring, notes and logos are saved in localStorage. Reloading retains them in the same browser profile. A different profile or device does not see those saves. People sharing the same browser profile can see the same data. The storage key is scoped to the site's path for convenience, **not** as a security boundary: other pages under the same origin can access its storage. Prefer a dedicated subdomain if you host unrelated code at the same origin. Clearing site data or using private browsing can remove projects; use JSON backups. Exports are local files and are readable by anyone you share them with. There is no automatic cloud sync. Hosting can log ordinary requests for static files; the editor does not send project contents. External catalog/reference links open only when clicked.

The virtual simulator cannot test physical cables, certify an installation, or replace review by a qualified electrician. Catalog dimensions and sizing outputs are indicative; verify product datasheets.

## Credits and licensing
The bundled [OpenCircuitLabs solver](docs/vendor/SOURCE.txt) retains its [MIT notice](docs/vendor/OPEN-CIRCUIT-LABS-LICENSE.txt). Catalog records link individually to their sources. Selected PV model names and rated outputs reference the [pinned SAM CEC dataset](https://github.com/NatLabRockies/SAM/blob/55e2cfae41010738aecef14207e8824302573947/deploy/libraries/CEC%20Modules.csv); the [SAM notice](docs/vendor/SAM-LICENSE.txt) is included. Brand names identify parts and do not imply endorsement. This export does not pick a public reuse license for the original app code; choose one separately if desired.

## Public UI refresh
The lightweight workbench keeps the same storage key and backup format as the first public ZIP. Update the source at the same Pages URL to retain local projects. The primary phone flow is **+ Εξάρτημα → search → tap to add**. Samples open as separate projects. Project backup, import, duplication and deletion are grouped under **Αρχεία έργων**.

## Exact placement and terminal bars
Tap a numbered slot, open **+ Εξάρτημα**, then choose a part. If the full width does not fit, the editor leaves the design unchanged and keeps the selected target. Clear the selection to return to automatic placement; dragging still uses the drop position.

The templates include a six-terminal **Κοινή μπάρα** and **Μπάρα γείωσης PE**. Only terminals on the same bar are joined internally. The common bar is unassigned (not automatically neutral), and the PE bar does not create an earth connection in the virtual solver. This is a layout and connectivity model, not an earthing design or electrical safety check.

## Wire colors
New wires default to **Αυτόματο**. The project display palette uses declared AC roles and recognized virtual source terminals, including continuity through each bar. Untyped or conflicting nets are dashed rather than guessed. Existing manual colors stay unchanged; the wiring check notes a mismatch with the drawing palette if a net has a definite role. The virtual DC red/black palette is a simulator convention, not a physical wiring specification.

## Cabinet layouts and photos
Use the cabinet preset or set up to 12 DIN rails with up to 72 module slots each. These are drawing capacities, not physical enclosure clearances or thermal limits. Existing rail-mounted COM and PE bars move off the rails without changing IDs or wiring. Add independent COM, N and PE bars with **+ Μπάρα**. Layout-only converter, smart-home and industrial templates have indicative terminals and sizes; match the manufacturer's actual documentation. The AC → DC calculator estimates power/energy from chosen efficiency and power factor; it does not simulate switching or a connected converter.

Photos are stored with their attribution and reuse terms in `docs/photos/`. Photos marked representative illustrate a family rather than an exact SKU. The appearance brand does not change model, terminals, ratings or wire connections. Unknown photos fall back to original vector artwork.

## Wiring safeguards and quick dialogs
The buttons beside the rails open connection editing, wiring/continuity checks and cabinet settings without scrolling to another section. Tap a mounted component outside wiring mode to edit it. Use the connection dialog to set roles, wire colors and labels; direct terminal taps use automatic color.

New and edited wires are rejected if they join conflicting known roles on the same modeled net, including indirect N–PE bridges through a common bar, or use invalid pins on recognized templates. Existing drawings and imports are preserved and checked without rewriting them. Real component pinouts remain unverified, even for known catalog models. Intentional neutral-earth bonding at the source, internal device behavior and installation compliance are outside the wiring check.

## Local save conflicts and recovery
The storage key and JSON backup format have not changed. Updated tabs serialize saves with Web Locks and compare their last-saved snapshot inside the lock. A stale tab keeps its draft open with an export option rather than replacing newer work. Export the draft before reloading. Close or refresh tabs running earlier builds; they do not participate in this check. On browsers without Web Locks, export to JSON; autosave fails closed.

If the saved workspace cannot be opened, valid records are shown without overwriting the original. You can export the original, or explicitly save the recovered workspace; that action first archives the original locally, where it stays available under **Αρχεία έργων**. No projects are sent to a server.

## Release verification
For each UI change, capture actual screenshots from the changed flow in the running app (preferably the GitHub Pages deployment) and share them with the owner. For cutout changes, check both the catalog tiles and mounted parts. Do not use mockups as evidence.
