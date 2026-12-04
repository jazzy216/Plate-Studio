# Plate Studio

Extract the entire ZIP and open index.html in a current desktop Chrome or Edge browser on macOS or Windows. The bundled editor, practice document, raster tools and PSD codec run locally. Optional web fonts, URL-based imports and Photopea online require internet access. Browsers can restrict clipboard or worker operations on local files. A static web server can serve the same folder without a build.

Open file replaces the workspace with a photo, layered JSON project or standard PSD. Drop a photo to add a layer. File → New starts a blank document. Save project (Command/Ctrl+S) downloads editable JSON. File → Export produces flattened images. Export PSD downloads a copy containing raster layers, preserving supported opacity, visibility, order and blend modes. Advanced PSD documents can open as their merged preview. PSD export clips content at the document bounds. Save the JSON master for subsequent editing. The title, ribbon and paper in the sample are three raster layers. Opened files are never overwritten.

Photopea online loads the official Photopea editor in a separate workspace when selected. Open your original document inside that editor. Both workspaces remain in the current tab when switching. If embedding is blocked, use the separate-tab link.

## Source
The custom interface and PSD bridge are in studio.js, studio.css and index.html. The local editing engine is miniPaint 4.14.3 (https://github.com/viliusle/miniPaint). The PSD codec is ag-psd 27.0.0 (https://github.com/Agamnentzar/ag-psd). License notices are in licenses and dist. This independent build does not include Photopea's proprietary source.
