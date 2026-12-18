# Poster and backdrop generator

The demo's posters, hero backdrops and title logos are drawn by `gen.html`
from the art directions in `specs.json`, and saved into `../img/`.

To swap in real artwork, replace the files in `img/` with the same names:
`<film-id>.jpg` (poster, 2:3), `bd-<film-id>.jpg` (backdrop, 16:9) and
`logo-<film-id>.png` (transparent title logo, hero films only).

To regenerate:

```bash
cd zivlo-demo/tools && npm i @fontsource/bebas-neue @fontsource/playfair-display @fontsource/anton @fontsource/inter @fontsource/cormorant-garamond @fontsource/oswald && node render.js
```

## Photos

Posters and banners now use real photos from `photos/` (Unsplash, supplied by Tigo). Each film in `specs.json` has `scene: "photo"` and these settings:

- `ph`: the photo name
- `fx`, `fy`: the focal point, from 0 to 1
- `z`: zoom
- `f`: a CSS filter used as a colour grade
- `tpos: "top"`: optional; puts the title at the top of the poster

Render with `node render.js`. Chromium is launched with `--allow-file-access-from-files` so the canvas can read the local photos.
