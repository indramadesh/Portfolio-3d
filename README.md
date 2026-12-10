# Indra Madesh Miryala — 3D portfolio

Two sites built from one content file:

| Page | Design |
|---|---|
| `index.html` | **Track**: off-white, olive and lime, with a scan-on-hover portrait, a collage, and a "Hall of builds" of 3D objects |
| `cinematic.html` | **Cinematic**: a dark, film-style 3D scene that the camera travels through as you scroll |

Both have a terminal (press the backtick key), a dot-matrix cursor trail, a media viewer for
screenshots and demo videos, and live GitHub stats.

Built with React, Vite, Three.js and React Three Fiber.

## Run it

```
npm install     # first time only
npm run dev     # opens a local address; edits appear instantly
```

`npm run build` writes the finished site to `dist/`, and `npm run preview` serves that folder.

## Change the content

**Everything is in `src/content.json`.** Both sites read it.

| To… | Do this |
|---|---|
| Add a project | Copy a `{ ... }` block in `projects`, paste it, change the text |
| Remove a project | Delete its whole block, including the comma after it |
| Pick a project's 3D shape | Set `object:` to `shield`, `qr`, `idcard`, `camera`, `grid`, `laptop`, `phone`, `chip` or `cube` |
| Give a project its own Cinematic scene | `featured: true`. The first 6 featured projects get scenes; the rest appear under "More work" |
| Add pictures or videos | Put files in `public/assets/projects/<name>/` and list them in `image`, `screenshots` or `videos` |
| Add a GitHub or demo button | Fill in the project's `github:` or `demo:` |
| Edit skills, education, certificates | Edit `skills`, `education`, `achievements` |
| Change your photo or résumé | Replace `public/assets/photo.jpg` or `public/assets/resume.pdf` |

If the page goes blank after an edit, a comma or quote is probably missing. The terminal running
`npm run dev` shows the line number.

## Admin page

`admin.html` is an editor for everything on the site: profile, projects (add, remove, reorder, upload images and videos), skills, education, certificates and links.

- **On your computer:** run `npm run dev` and open `http://localhost:5173/admin.html`. No key is needed; Save writes straight to this folder.
- **On the published site:** open `<your site address>/admin.html` and sign in with your access key. "Save and publish" commits the change to GitHub and the site rebuilds in about two minutes.

**The access key** is a GitHub token that only you hold. Create it on GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Choose "Only select repositories" and pick this site's repository, then set the permission **Contents: Read and write**. Keep the token private and never paste it into a file in this folder. It is not stored in the site; you type it in each time.

Anyone can open the admin page address, but without the key it can neither read nor change anything. Files larger than 25 MB cannot be uploaded through the admin page; add those to `public/assets/` by hand.

## Where things are

| Path | What it is |
|---|---|
| `src/content.json` | All content |
| `src/track/` | The Track site |
| `src/cinematic/` | The Cinematic site |
| `src/shared/objects.jsx` | The 3D object library. Add a new shape here and it becomes available by name |
| `src/shared/` | Cursor trail, terminal, media viewer, GitHub stats |
| `public/assets/` | Photo, résumé, screenshots, videos |

## Publish for free (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes the site on every push to `main`.

1. Create a repository on GitHub and push this folder to it.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push. A minute or two later the site is live, and every later push updates it.

## Notes

- Visitors who turn on "reduce motion" get the same content without the animation, and the cursor
  trail is off on touch screens.
- All content is taken from the project folders and the profile you provided. Nothing is invented.
