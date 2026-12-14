# My portfolio

A fast, mobile-friendly portfolio for Photoshop and After Effects work, hosted free on GitHub Pages and edited with **Pages CMS**, a visual editor, so you never have to touch code.

```
index.html     home page
project.html   one template for every project page
site.json      your name, bio, contact, showreel   (edited via Pages CMS)
projects.json  your projects                       (edited via Pages CMS)
media/         images and videos you upload (created on first upload)
style.css      colours and fonts are at the top
main.js        site logic (no need to touch)
.pages.yml     tells Pages CMS what the editor looks like
CNAME          your custom domain (added by GitHub)
```

## 1. Hosting

The site lives in the `portfolio` repository on GitHub and is published with GitHub Pages at https://pacheco.quest. Every change saved in Pages CMS goes live about a minute later.

## 2. Edit with Pages CMS

1. Go to **https://app.pagescms.org** and sign in with GitHub.
2. Allow it access to your portfolio repository.
3. Open the repo. You'll see **Site info** and **Projects** in the sidebar.
   - Fill in forms, upload images and videos with the media picker, and drag projects to reorder them.
   - Click **Save**. Pages CMS commits the change to GitHub, and the live site updates about a minute later.

**Tips**
- Each project's *Web address name* must be unique, lowercase, with dashes (e.g. `glass-garden`).
- Anything left empty shows a grey placeholder or is hidden.
- Put full videos on YouTube or Vimeo and paste the ID, e.g. `youtube.com/watch?v=`**`dQw4w9WgXcQ`**. Only upload *short* loops directly.

## 3. Preparing your files

| What | Export settings |
|---|---|
| Grid thumbnails | JPG or WebP, 1600 px wide, **4:3 crop**, under ~400 KB |
| Full images | JPG or WebP, ~2400 px on the long side, under ~1 MB |
| Hover / hero loops | MP4 (H.264), 720p, **no audio**, 3–8 s, under ~3–5 MB |

Use lowercase file names without spaces, e.g. `glass-garden-thumb.jpg`.

## 4. Use your own domain

1. In the repo, go to **Settings → Pages → Custom domain**, enter your domain and save.
2. In your domain's DNS settings (where you bought it), add:
   - **`www.yourdomain.com`:** a `CNAME` record named `www` pointing to `yourusername.github.io`
   - **The bare `yourdomain.com`:** four `A` records named `@` pointing to
     `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - **Or a subdomain**, e.g. `portfolio.yourdomain.com`: a `CNAME` record named `portfolio` pointing to `yourusername.github.io`
3. Once DNS has updated (minutes to a few hours), tick **Enforce HTTPS**.

Only change records for the website. **Leave MX records (email) alone.** It's also worth verifying the domain in your GitHub account settings (Settings → Pages → Add a domain) so no one else can claim it.

## Previewing on your computer

The site loads its content from the JSON files, so double-clicking `index.html` won't work. Either just check the live site after saving, or run this in the folder and open http://localhost:8000:

```
python3 -m http.server
```

## Restyling

Change the variables at the top of `style.css`. `--accent` is the orange, `--text` is the black and `--bg` is the white background.
