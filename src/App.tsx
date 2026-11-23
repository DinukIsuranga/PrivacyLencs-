
import { useEffect, useState } from "react";
import FileUpload from "./components/FileUpload";
import PDFPreview from "./components/PDFPreview";
import "./App.css";

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");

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
            <PDFPreview file={selectedFile} />
          ) : (
            <img src={previewUrl} alt="Document preview" />
          )}
        </section>
      )}

      </main>
    </div>
  );
}

export default App;
