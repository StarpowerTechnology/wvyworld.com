# WVY World

One page, one seamless universe. No build step: upload this folder to any static host.

| Path | What is in it |
| --- | --- |
| `index.html` | The page |
| `src/content.js` | **Edit this one.** Words, links, planet positions and sizes, and where the star hangs |
| `src/main.js` | Scrolling, clicking, flights, the draw loop |
| `src/core/` | Space, star light and shadows, camera flights, free camera, world loading |
| `src/worlds/` | One file per planet, plus the mascot and the contact badges |
| `src/chat/` | Chat window and the WVY-23M runner |
| `src/yarn/` | Knitted buttons and bubbles |
| `models/wvy-23m/` | Model weights and tokenizer |
| `img/` | Star logo and the planet pictures shown while a world loads |
| `vendor/` | three.js |

To try it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.
