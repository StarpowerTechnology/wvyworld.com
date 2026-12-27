# WVY World

A choice at the door: one seamless 3D universe, or just the chat. No build step: upload this folder to any static host.

| Path | What is in it |
| --- | --- |
| `index.html` | The home page: pick WVY World 3D or the clean chat. `css/start.css`, `src/start.js`, and the filmed planet `img/planet.mp4` |
| `3d.html` | WVY World 3D |
| `chat.html` | The clean chat, no 3D, with the same animated prompt bar. `css/clean-chat.css` and `src/chat/clean.js`. Same models and same saved chats as the Chat planet |
| `src/old-links.js` | Sends links like `wvyworld.com/#chat` on to the 3D site |
| `viewer.html` | The walled-off page that runs the scenes WVY makes |
| `src/content.js` | **Edit this one.** Words, links, planet positions and sizes, and where the star hangs |
| `src/main.js` | Scrolling, clicking, flights, the draw loop |
| `src/core/` | `pace.js`, `detail.js` and `postcards.js` keep it fast. Space, star light and shadows, camera flights, free camera, world loading |
| `src/worlds/` | One file per planet, plus the mascot and the contact badges |
| `src/chat/` | Chat window, the animated prompt bar, voice, the model picker, `actions.js` (the buttons under an answer and the temperature), and one runner per model (`model*.js` for WVY-23M, `superwvy*.js` for SuperWVY) |
| `css/` | `site.css` the page, `chat.css` the chat window, `buttons.css` the old knitted buttons, not in use |
| `tools/` | `knit-buttons.html` knits new button pictures. Not used by the site itself |
| `models/` | Weights and tokenizer of each model in the chat. `superwvy-103b-zero-1.6m/model.bin` and `superwvy-56b-zero-1m/model.bin` are gzip packs, the second one from inside `SuperWVY Chat.html` in the model's own repo |
| `img/` | Star logo, knitted buttons, and the planet pictures shown while a world loads. |
| `vendor/` | three.js |

To try it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.
