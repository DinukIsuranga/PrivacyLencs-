# PrivacyLens

**Smart Personal Information Detection and Redaction Tool**

PrivacyLens is an academic web application for reviewing personal information in images and PDF documents before sharing. It combines browser-based document previews, optical character recognition (OCR), and pattern matching to identify candidate identifiers.

## Project links

- [Live website](https://privacy-lencs-jt4n.vercel.app/)
- [GitHub repository](https://github.com/DinukIsuranga/PrivacyLencs-)

## Features

- Select image and PDF files for preview.
- Navigate between PDF pages.
- Extract text from images and PDF pages using OCR.
- Identify candidate NIC numbers, email addresses, and phone numbers.
- Review detected items and their highlights in the PDF prototype.
- Export a visually marked PDF from the prototype.

Detection can miss or incorrectly flag information. The visual PDF export is a prototype and has not been verified to permanently remove underlying content.

### Planned improvements

- Address detection and manual region selection
- Broader OCR and detection evaluation
- Further development of PDF export

## Technology stack

| Technology | Purpose |
|---|---|
| React and TypeScript | Interface and typed application components |
| Vite | Development server and production builds |
| Tesseract.js | OCR |
| PDF.js | PDF preview and rendering |
| pdf-lib | Prototype PDF output |
| HTML and CSS | Page structure and styling |
| Regular expressions | Structured pattern matching |
| ESLint | Static code checks |

## Run locally

Install Node.js, npm, and Git. Node.js 24 was used for local development.

```bash
git clone https://github.com/DinukIsuranga/PrivacyLencs-.git
cd PrivacyLencs-
npm ci
npm run dev
```

Open the local URL printed in the terminal, usually `http://localhost:5173`. OCR may need to download language assets on first use.

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build production assets into `dist/` |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview the production build locally |

## Project structure

```text
src/
├── assets/
├── components/
│   ├── FileUpload.tsx
│   ├── OCRPanel.tsx
│   ├── PDFOCRPanel.tsx
│   └── PDFPreview.tsx
├── services/
│   ├── detectionService.ts
│   └── ocrService.ts
├── App.tsx
├── App.css
├── index.css
└── main.tsx
```

## Testing

The TypeScript production build and ESLint checks passed during local development. Manual testing was reported for file selection, previews, PDF navigation, and the OCR workflow. These checks do not establish detection accuracy across all documents.

## Deployment

The project is configured for a Vite deployment on Vercel.

| Setting | Value |
|---|---|
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |

Import the GitHub repository into Vercel and deploy using these settings.

## Developer

**Dinuk Isuranga**  
Information and Communication Technology Undergraduate  
University of Vavuniya, Sri Lanka

- [GitHub](https://github.com/DinukIsuranga)
- [LinkedIn](https://www.linkedin.com/in/dinuk-liyanawanni-arachchi-7a3497345/)

## License

Developed for academic purposes. No open-source license has been selected yet.
