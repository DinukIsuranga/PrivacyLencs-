
import { useEffect, useState } from "react";
import FileUpload from "./components/FileUpload";
import PDFPreview from "./components/PDFPreview";
import OCRPanel from "./components/OCRPanel";
import "./App.css";
import PDFOCRPanel from "./components/PDFOCRPanel";

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

  // Create image preview URL
  useEffect(() => {
    if (!selectedFile || selectedFile.type === "application/pdf") {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  return (
    <div className="app">
      <header>
        <h1>PrivacyLens</h1>
        <p>Protect your personal information before sharing.</p>
      </header>

      <main>
        <FileUpload onFileSelect={setSelectedFile} />

        {selectedFile && (
          <section className="preview">
            <h2>Selected File</h2>
            <p>{selectedFile.name}</p>

            {selectedFile.type === "application/pdf" ? (
  <>
              <PDFPreview file={selectedFile} />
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
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
