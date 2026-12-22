# Keygrip

A camera studio for still pictures, in the same category as AI video generators such as Higgsfield, with its own name,
design, artwork and code. It is separate from Blender and nothing in Blender's build refers to it.

    cd keygrip
    npm start        # http://127.0.0.1:4173, no install step
    npm test

## What it does

- **Moves**: 18 camera moves, up to three stacked per shot, with strength and pacing.
- **Studio**: six original start frames or your own picture, looks, weather, focus, depth, five frame shapes, undo.
- **Sequence**: several shots rendered as one silent video, up to 1080p.
- **Library**: clips stay in the browser (IndexedDB) until deleted.

The built-in engine gives a picture relief and moves a virtual camera through it. It does not animate people or invent
new content. Built-in frames have exact depth; for uploads, depth is estimated from the subject you mark.

## AI generation

Set `FAL_KEY` and a "Generate with AI" button appears. It sends the start frame, your text and the chosen moves to
[fal.ai](https://fal.ai), which charges your account.

    FAL_KEY=... npm start

| Variable | Default |
| --- | --- |
| `FAL_MODEL` | `fal-ai/kling-video/v2.1/standard/image-to-video` |
| `PORT`, `HOST` | `4173`, `127.0.0.1` |

A replacement model must accept `prompt`, `image_url` and `duration` ("5" or "10") and return `video.url`.
There are no user accounts or spending limits, so do not expose a server that has a key to the internet.

## Files

`public/moves.js` moves, looks, prompt words · `public/scenes.js` start frames · `public/engine.js` WebGL2 camera ·
`public/webm.js` video writer · `public/app.js` interface · `server.mjs` static files and model proxy
