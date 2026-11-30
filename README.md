# Scribblemark

Scribblemark is a Typora-inspired Markdown writing app for developers and writers.

## Repository structure

- `docs/product-architecture.md` — product architecture and technology stack.
- `preview/` — static website preview.

## Local preview

Run the static site from the `preview/` folder:

```bash
cd preview
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/` in your browser.

The preview supports English and Chinese switching through the language button in the navigation bar.

## GitHub Pages

The site deploys automatically from `main` through `.github/workflows/deploy-pages.yml`.

After GitHub Pages is enabled with **Source: GitHub Actions**, open:

https://nuowei2543.github.io/Scribblemark/
