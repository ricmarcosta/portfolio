# Portfólio & Curriculum Vitae — Ricardo Baena da Costa

Web app estático de portfólio profissional desenvolvido em **Angular + TypeScript**, projetado para hospedagem no **GitHub Pages** com deploy automatizado via **GitHub Actions**.

## Principais Recursos

- **Design minimalista e responsivo (*mobile-first*)** com paleta em **azul petróleo** (*Light / Dark mode*).
- **Internacionalização (i18n)** completa em **Português (`PT`)**, **Inglês (`EN`)** e **Francês (`FR`)**.
- **Dados estruturados** em JSON/TS (`src/app/data/`) para manutenção rápida.
- **Currículo em PDF por idioma** (`public/assets/cv/cv-pt.pdf`, `cv-en.pdf`, `cv-fr.pdf`) com fallback de impressão limpa caso algum arquivo ainda não tenha sido adicionado.
- **Privacidade preservada:** telefone pessoal e endereço residencial foram omitidos do código-fonte e os documentos originais da raiz estão listados no `.gitignore`.
- **Compatibilidade total com GitHub Pages:** cálculo automático de `--base-href`, geração de `404.html` para rotas SPA e `.nojekyll`.

## Estrutura dos Dados

- `src/app/data/profile.data.ts`: nome, e-mail, links sociais, foto e caminhos dos PDFs.
- `src/app/data/i18n/pt.json`: textos e currículo em Português.
- `src/app/data/i18n/en.json`: textos e currículo em Inglês.
- `src/app/data/i18n/fr.json`: textos e currículo em Francês.

## Como adicionar os PDFs do currículo

Coloque versões **sem telefone e sem endereço residencial** dentro de `public/assets/cv/`:

- `public/assets/cv/cv-pt.pdf`
- `public/assets/cv/cv-en.pdf`
- `public/assets/cv/cv-fr.pdf`

## Desenvolvimento Local

```bash
npm install
npm start
```

Build de produção:

```bash
npm run build:gh-pages
```

## Deploy no GitHub Pages

A cada `push` na branch `main`, o workflow `.github/workflows/deploy.yml` realiza o build do Angular com o `--base-href` apropriado para o repositório e publica automaticamente no GitHub Pages.
