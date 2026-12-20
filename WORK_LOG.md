# PrivacyLens – Project Work Log

**Project:** PrivacyLens  
**Description:** Protect your personal information before sharing.  
**Technology:** React, TypeScript, Vite, PDF.js, Tesseract.js  
**Project Plan:** 12 Sessions – 72 Planned Hours  
**Session Duration:** 6 Hours

---

## Project Overview

PrivacyLens is a privacy-focused web application designed to identify and redact sensitive personal information from images and PDF documents.

All document processing is designed to take place locally in the browser.

## Session 01–12 Progress

| Session | Planned Work | Status |
|---|---|---|
| 01 | Project initialization and GitHub setup | Partially confirmed |
| 02 | Image upload and preview | Previously implemented; hours unconfirmed |
| 03 | PDF preview using PDF.js | Previously implemented; hours unconfirmed |
| 04 | Image OCR using Tesseract.js | Previously implemented; hours unconfirmed |
| 05 | PDF OCR | Previously implemented; hours unconfirmed |
| 06 | NIC, phone and email detection | Previously implemented; hours unconfirmed |
| 07 | Address detection and Sinhala/Tamil evaluation | Pending confirmation |
| 08 | Review and highlighting | Previously implemented; hours unconfirmed |
| 09 | Image redaction | Previously implemented; hours unconfirmed |
| 10 | Permanent PDF redaction | Previously tested; hours unconfirmed |
| 11 | Security, accuracy and optimization | In progress |
| 12 | Final testing and documentation | Pending |

---

## Progress Update – 2026-12-20

### Task: Dependency Security Review

**Status:** Completed  
**Actual Hours:** Not recorded

### Completed Tasks

- Executed npm audit.
- Identified cross-spawn and minimatch vulnerabilities.
- Executed npm audit fix.
- Updated 3 packages.
- Re-ran npm audit successfully.

### Security Results

Before:
- 2 vulnerabilities.

After:
- 0 vulnerabilities.

### Production Build Verification

Command:

`npm run build`

Results:
- TypeScript compilation successful.
- 220 modules transformed.
- Production build successful.
- Build completed in 998ms.

### Remaining Warnings

- JavaScript bundle exceeds 500 kB.
- Tesseract.js install-script approval warning.

### Next Steps

- Test image upload and preview.
- Test PDF preview.
- Verify image and PDF OCR.
- Test NIC, phone, email and address detection.
- Verify image and permanent PDF redaction.
- Investigate bundle optimization.
- Evaluate detection accuracy using labelled synthetic samples.

---

## Testing Policy

- Use synthetic test data only.
- Never upload real NIC numbers or personal documents to GitHub.
- Keep document processing in the browser.
- Report measured Precision, Recall and F1 scores only after actual evaluation.

## Future Documentation

Each work session must record:

- Date
- Actual hours spent
- Completed tasks
- Files changed
- Tests and results
- Blockers
- Next steps

**Note:** Planned tasks are not considered completed until verified and confirmed.