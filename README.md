# WVY World

Three doors on the home page: one seamless 3D universe, just the chat, or the research site. No build step: upload this folder to any static host.

| Path | What is in it |
| --- | --- |
| `index.html` | The home page: pick WVY World 3D, the clean chat or Research. `css/start.css`, `src/start.js`, and the filmed planet, star and book: `img/planet.mp4`, `img/star.mp4`, `img/book-light.mp4` and `img/book-dark.mp4`, one for each color mode |
| `3d.html` | WVY World 3D |
| `chat.html` | The clean chat, no 3D, with the same animated prompt bar. `css/clean-chat.css` and `src/chat/clean.js`. Same models and same saved chats as the Chat planet |
| `research/` | The research site. The front page, `index.html`, is animated and has its own files in `research/home/`. The other pages are plain, with no 3D: film, 3D, music, intelligence, vision, technology, SuperWVY, Empty-56M and models. `css/research.css` is the look, `src/research/lanes.js` draws the map of Empty-56M, `src/research/charts.js` the charts of SuperWVY and the “Watch it think” box |
| `src/research/site.js` | **Edit this one** for the blog list, the menu, and the Discord, GitHub and Hugging Face links on the Research pages |
| `research/blog/` | One file per post, plus `_template.html` to copy |
| `research/threejs/` | Three.js for 3D artists, the guide with 60 live examples. It loads three.js from a CDN, so its page allows that one |
| `research/files/smallest.py` | The 816-weight model shown on the Technology page |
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
| `vendor/` | three.js, and the two typefaces of the Research pages |

To try it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

## The Research front page

- Everything only that page uses is in `research/home/`: `site.css`, `js/` (the page, painted sky, knitted cloth and the star), `mascot/`, and the test results in `data/tests.json` with a picture in `img/` and the model's own file in `scenes/` for each one.
- It runs both models with the same files as the chat: `src/chat/` and `models/`.
- `src/research/site.js` loads there with `data-bare`, which means no shared menu or footer, only the blog list and the links.
- The page before it is in the history. `git revert` the commit that added `research/home/` to bring it back.

## Add a blog post

1. Copy `research/blog/_template.html` and give the copy a short name, like `new-model.html`.
2. Write the title, one sentence and the post in it. The notes inside the file say where. Take out the `noindex` line.
3. Open `src/research/site.js` and add one line at the top of `POSTS` with the date, title, one sentence, file name and kind.

The post then shows on the blog page, and the newest three show on the Research page.

## Films and charts

- The films on the 3D page are SuperWVY's own answers. Each one was asked for with the prompt under it (seed 5), and its three.js code was drawn frame by frame into `img/research/`.
- The charts in `img/research/` named `atlas`, `values` and `firing` were computed from `models/superwvy-56b-zero-1m/model.bin` and `models/wvy-23m/`. If a model file changes, they have to be made again. `tools/charts.py` does that.
- “Watch it think” runs the model through `src/chat/superwvy.js`. It sets `model.fire` to a list, and the model writes down each neuron that fires.

## Numbers on the Research pages

Every score comes from a model card on Hugging Face. When a card changes, change it here too: `research/models.html`, and the page or post of that model.
