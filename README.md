# WVY World

One page, one seamless universe. No build step: upload this folder to any static host.

| Path | What is in it |
| --- | --- |
| `index.html` | The page |
| `viewer.html` | The walled-off page that runs the scenes WVY makes |
| `src/content.js` | **Edit this one.** Words, links, planet positions and sizes, and where the star hangs |
| `src/main.js` | Scrolling, clicking, flights, the draw loop |
| `src/core/` | `pace.js`, `detail.js` and `postcards.js` keep it fast. Space, star light and shadows, camera flights, free camera, world loading |
| `src/worlds/` | One file per planet, plus the mascot and the contact badges |
| `src/chat/` | Chat window, the animated prompt bar, voice, and the WVY-23M runner |
| `css/` | `site.css` the page, `chat.css` the chat window, `buttons.css` the old knitted buttons, not in use |
| `tools/` | `knit-buttons.html` knits new button pictures. Not used by the site itself |
| `models/wvy-23m/` | Model weights and tokenizer |
| `img/` | Star logo, knitted buttons, and the planet pictures shown while a world loads. |
| `vendor/` | three.js |

To try it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.
