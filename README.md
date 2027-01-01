# Jamie Mei's Professional Portfolio

A scroll-driven resume told as a half-written book lying on a desk: life is a story, and I just write what I have lived on its pages.

🔗 **Live Demo:** [Here's the page URL](https://meitzuen.github.io/portfolio/)

---

## 🚀 Overview

- **The book:** a cover, a prologue, four chapters of work, appendices for projects and skills, and a blank last page a visitor can write on and send by email.
- **Scrollytelling:** scrolling opens the book, turns the pages, writes the words, draws the red pencil lines and moves the daylight from morning to lamplight. Scrolling back undoes it.
- **Kept between the pages:** an inkblot card, a sticky note, a parcel, a sketch and a game cartridge. Opening one shows the full record of that job.
- **Plain resume:** everything on one page at `#resume`, ready to print or save as PDF. Printing from any page prints this version.
- **Bilingual:** Traditional Chinese (default) and English.
- **Any screen:** two facing pages on large screens, one page at a time on phones. Besides scrolling, turn pages with the buttons, arrow keys or a swipe.
- **Fallbacks:** without JavaScript the pages read as one long document; with reduced motion, pages change without animation; browsers without the CSS Custom Highlight API fade text in instead of writing it.

## 🛠️ Built With

HTML, CSS and vanilla JavaScript, with no build step. Fonts come from Google Fonts (Iansui, Literata, Noto Serif TC). Hosted on GitHub Pages.

## 📁 Project Structure

```text
/
├── classic/      # The simple version of the site; the top bars of both versions link to each other
├── images/       # Logo and favicon
│   └── scene/    # Desk, cover, paper, light and objects, rendered for this site
├── index.html    # All content: the book first, then the plain resume
├── script.js     # Scroll story, language, notes, blank page
└── styles.css    # Book, kept objects, plain resume, print layout
```

## ✏️ Editing the content

- Each text appears twice in `index.html`, as `lang="zh-Hant"` and `lang="en"`. Change both.
- Job details live only in the `#resume` section. The notes in the book copy them from there, matched by `data-job` and `data-note`.
- Pages are `<section class="leaf">` in reading order. On large screens the cover stands alone and the rest pair up, so add pages two at a time to keep chapters on the left. The scroll length is worked out from the amount of text. If pages move, update the page numbers in `DAY` in `script.js`, which sets the light.
- After changing a stylesheet or script, change its `?v=` number in the page that loads it. The live site's cache keeps the old file for up to four hours otherwise.

Open `index.html` in a browser, or serve the folder with any static file server. The repo ships with `.prettierrc` and VS Code settings that format on save.

## 📬 Contact

- **Email:** [mei.tzu.en@gmail.com](mailto:mei.tzu.en@gmail.com)
- **LinkedIn:** [Jamie Mei](https://www.linkedin.com/in/meitzuen/)
- **Location:** Taipei, Taiwan
