# NOVENTA AMP

A one-page music player for the song rollout. Silver shell, blue screen, early-2000s style.

**The only files you normally edit:**

| To change... | Edit |
|---|---|
| Songs, titles, links, settings | `js/config.js` |
| Colors, fonts, effects | `css/skin.css` |
| Music and pictures | the folders inside `assets/` |

Open these files with VS Code or any plain text editor (not Word). Save, then refresh the page.

---

## 1. Add your music

No songs are included, so the player says **FILE NOT FOUND** until you add them.

1. Export your songs as **MP3**.
2. Name the full song `track1.mp3` and the 30-second snippet `track2-preview.mp3`.
3. Put both in `assets/audio/`.

The player plays the whole file it is given, so cut the snippet to 30 seconds yourself.

> **Important:** anything you publish can be downloaded by anyone, even without a download
> button. Before release day, only upload audio you're comfortable having out in public.

## 2. Change titles, covers and backgrounds

In `js/config.js`, each song looks like this:

```js
{
  title: "Never Did Let You",
  artist: "NOVENTA",
  type: "full",
  src: "assets/audio/track1.mp3",
  cover: "assets/covers/track1.jpg",
  background: "assets/backgrounds/track1.svg"
},
```

- **Title:** change the words between the quotes.
- **Type:** `"full"` or `"preview"`. Preview adds the PREVIEW tag.
- **Cover:** put a square picture (about 600 x 600) in `assets/covers/`, then write its name here, e.g. `"assets/covers/my-cover.jpg"`.
- **Background:** put a large picture (about 1920 x 1080, under 500 KB if possible) in `assets/backgrounds/` and write its name here. Use `""` to get the default background.
- **Default background:** the `defaultBackground` line near the bottom of the file.

Keep every quote and comma. If the start screen says **SETTINGS ERROR**, one of them is missing.

File names must match exactly. On the published site, `Cover.jpg` and `cover.jpg` are different files.

**Profile picture:** the `profileImage` line near the top of `config.js`. It shows on the start screen
and as the small icon in the browser tab. The current one is `assets/covers/profile.jpg`.

## 3. Add your links

In `js/config.js`, paste each address between the quotes:

```js
links: {
  presave: "https://your-presave-link.com",
  spotify: "",
  ...
```

An empty link shows **COMING SOON**. A filled one opens in a new tab.

To turn off the button click sounds, change `clickSounds: true` to `clickSounds: false`.

## 4. Change the look

Open `css/skin.css`. **Part 1** at the top is a labeled list of colors, fonts and effects:

```css
--lcd-text: #d3e8ff;
```

Change a value, save and refresh. For example, `#d3e8ff` to `#7dff6b` turns the display text green.
`css/base.css` holds sizes and positions, so you can leave it alone.

## 5. Preview it on your computer

Double-clicking `index.html` shows the page, but **sound won't work** that way because of a browser
safety rule. Instead:

1. Double-click **Preview NOVENTA AMP** in this folder. A small black window appears and the player
   opens in your browser.
2. Keep the black window open while you look around. After changing a file, just refresh the page.
3. Close the black window when you're done.

Only you can see this preview. It uses Node.js, which is already installed on your computer. On a
computer without it, install the free version from [nodejs.org](https://nodejs.org) first.

## 6. Publish on GitHub Pages

1. Sign in at [github.com](https://github.com).
2. Click **+** (top right), then **New repository**. A repository is a project folder on GitHub.
3. Name it `noventa-amp`, choose **Public**, and click **Create repository**.
4. On the next page, click **uploading an existing file**.
5. Open the `noventa-amp` folder on your computer, select what's inside it
   (`index.html`, `css`, `js`, `assets`, `README.md`), and drag it onto the GitHub page.
   Skip `preview` and `Preview NOVENTA AMP`: the website doesn't need them.
   Don't drag the outer folder itself. Each file must be under 25 MB.
6. Wait for the uploads to finish, then click **Commit changes** (this means "save").
7. Go to **Settings** (top of the repository), then **Pages** (left side).
8. Under **Branch**, choose **main** and **/ (root)**, then click **Save**.
9. Wait a minute or two and refresh. Your address appears at the top:
   `https://YOUR-USERNAME.github.io/noventa-amp/`

**To update the site later:** open the repository, go to the folder the file belongs in, click
**Add file > Upload files**, drag in the new version, and commit. Changes show up within a few
minutes. If you still see the old version, refresh with **Ctrl + F5**.

---

## If something looks wrong

| You see | Try |
|---|---|
| FILE NOT FOUND | Check that the file is in `assets/audio/` and the name matches `config.js` exactly |
| SETTINGS ERROR | A quote or comma is missing in `js/config.js` |
| Player works but is silent | You may have opened the file directly. See section 5 |
| A cover doesn't show | The file name doesn't match. The player just hides a missing cover |

## Going further

- **New look:** edit `css/skin.css`. Desktop art behind the player goes in `--decor-image`.
- **New visualizer:** replace `js/visualizer.js`. The top of the file lists the four functions it needs.
- **Fonts:** VT323 and Silkscreen, both free under the SIL Open Font License. Keep their license files in `assets/fonts` with them.
