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
