# Scribblemark

Scribblemark is a Typora-inspired Markdown writing app for developers and writers.

## Repository structure

- `docs/product-architecture.md` — product architecture and technology stack.
- `preview/` — static website preview.
- `app/` — first local writing version of the Markdown editor.

## Local preview

Run the static site from the `preview/` folder:

```bash
cd preview
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/` in your browser.

The preview supports English and Chinese switching through the language button in the navigation bar.

## App prototype

Run the editor prototype from the `app/` folder:

```bash
cd app
python3 -m http.server 4176 --bind 127.0.0.1
```

Open `http://127.0.0.1:4176/` in your browser.

The prototype includes Markdown rendering, file and outline navigation, sample workspace persistence, custom CSS, HTML export, print-to-PDF, and a command palette.

## GitHub Pages

The site deploys automatically from `main` through `.github/workflows/deploy-pages.yml`.

After GitHub Pages is enabled with **Source: GitHub Actions**, open:

https://nuowei2543.github.io/Scribblemark/
