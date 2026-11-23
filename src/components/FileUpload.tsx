
import { useState } from "react";

interface FileUploadProps {
  onFileSelect: (file: File) => void;
}

function FileUpload({ onFileSelect }: FileUploadProps) {
  const [error, setError] = useState("");

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp",
      "application/pdf",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select PNG, JPG, WEBP or PDF.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be less than 5MB.");
      return;
    }

    setError("");
    onFileSelect(file);
  };

  return (
    <div className="upload-box">
      <h2>Upload Your Document</h2>
      <p>Select an image or PDF to scan for personal information.</p>

      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        onChange={handleFileChange}
      />

      {error && <p className="error">{error}</p>}

      <small>Supported: PNG, JPG, WEBP, PDF (Max 5MB)</small>
    </div>
  );
}

export default FileUpload;
