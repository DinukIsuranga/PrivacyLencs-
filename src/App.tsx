
import { lazy, Suspense, useEffect, useState } from "react";
import FileUpload from "./components/FileUpload";
import "./App.css";

const PDFPreview = lazy(() => import("./components/PDFPreview"));
const OCRPanel = lazy(() => import("./components/OCRPanel"));
const PDFOCRPanel = lazy(() => import("./components/PDFOCRPanel"));

function App() {
  const [selection, setSelection] = useState<{ file: File; previewUrl: string; id: number } | null>(null);
  const selectedFile = selection?.file ?? null;
  const previewUrl = selection?.previewUrl ?? "";

  const handleFileSelect = (file: File) => {
    const url = file.type.startsWith("image/") ? URL.createObjectURL(file) : "";
    setSelection((previous) => ({ file, previewUrl: url, id: (previous?.id ?? 0) + 1 }));
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <div className="app">
      <header>
        <h1>PrivacyLens</h1>
        <p>Protect your personal information before sharing.</p>
      </header>

      <main>
        <FileUpload onFileSelect={handleFileSelect} />

        {selectedFile && (
          <section className="preview">
            <h2>Selected File</h2>
            <p>{selectedFile.name}</p>

            <Suspense fallback={<p>Loading preview...</p>}>
            {selectedFile.type === "application/pdf" ? (
  <>
              <PDFPreview key={selection?.id} file={selectedFile} />
              <PDFOCRPanel file={selectedFile} />
              </>
              ) : selectedFile.type.startsWith("image/") ? (
             <OCRPanel
                file={selectedFile}
                previewUrl={previewUrl}
              />
            ) : (
              <p>Unsupported file type.</p>
            )}
            </Suspense>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
