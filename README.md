# Jamie Mei's Professional Portfolio

An interactive resume told as a half-written book: life is a story, and I just write what I have lived on its pages.

🔗 **Live Demo:** [Here's the page URL](https://meitzuen.github.io/portfolio/)

---

## 🚀 Overview

- **The book:** a cover, a prologue, four chapters of work, appendices for projects and skills, and a blank last page a visitor can write on and send by email.
- **Kept between the pages:** a student card, a sticky note, a parcel label, a blueprint and a game cartridge. Opening one shows the full record of that job.
- **Plain resume:** everything on one page at `#resume`, ready to print or save as PDF. Printing from any page prints this version.
- **Bilingual:** Traditional Chinese (default) and English.
- **Any screen:** two facing pages on large screens, one page at a time on phones. Turn pages with the buttons, arrow keys or a swipe.
- **Fallbacks:** without JavaScript the pages read as one long document; with reduced motion, pages change without animation.

## 🛠️ Built With

HTML, CSS and vanilla JavaScript, with no build step. Fonts come from Google Fonts (Iansui, Literata, Noto Serif TC). Hosted on GitHub Pages.

## 📁 Project Structure

```text
/
├── images/       # Logo and favicon
├── index.html    # All content: the book first, then the plain resume
├── script.js     # Page turning, language, notes, blank page
└── styles.css    # Book, kept objects, plain resume, print layout
```

## ✏️ Editing the content

- Each text appears twice in `index.html`, as `lang="zh-Hant"` and `lang="en"`. Change both.
- Job details live only in the `#resume` section. The notes in the book copy them from there, matched by `data-job` and `data-note`.
- Pages are `<section class="leaf">` in reading order. On large screens the cover stands alone and the rest pair up, so add pages two at a time to keep chapters on the left.

Open `index.html` in a browser, or serve the folder with any static file server. The repo ships with `.prettierrc` and VS Code settings that format on save.

## 📬 Contact

- **Email:** [mei.tzu.en@gmail.com](mailto:mei.tzu.en@gmail.com)
- **LinkedIn:** [Jamie Mei](https://www.linkedin.com/in/meitzuen/)
- **Location:** Taipei, Taiwan
