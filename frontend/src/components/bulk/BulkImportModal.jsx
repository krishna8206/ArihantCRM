import { useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { Modal } from '../common/Modal';
import './BulkImportModal.css';

export function BulkImportModal({
  isOpen,
  onClose,
  title = 'Bulk Excel Import',
  hint = 'Upload an .xlsx, .xls, or .csv spreadsheet matching the agreed column headers.',
  onUpload,
}) {
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function handleClose() {
    setFile(null);
    setResult(null);
    setError('');
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setSubmitting(true);
    setError('');
    setResult(null);
    try {
      const res = await onUpload(file);
      setResult(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Bulk import failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={title}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Close
          </button>
          <button
            type="submit"
            form="bulk-import-form"
            className="btn btn-primary"
            disabled={!file || submitting}
          >
            {submitting ? 'Importing...' : 'Upload & Import'}
          </button>
        </>
      }
    >
      <form id="bulk-import-form" className="bulk-import-form" onSubmit={handleSubmit}>
        <p className="bulk-import-hint">{hint}</p>

        {error && <div className="alert-error">{error}</div>}

        <label className="bulk-dropzone">
          <UploadCloud size={28} />
          <strong>{file ? file.name : 'Click to select .xlsx, .xls, or .csv file'}</strong>
          <span>Maximum file size: 10 MB</span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
        </label>

        {result && (
          <div className="bulk-result-box">
            <div className="alert-success">
              Imported {result.importedCount} of {result.totalRows} rows
              {result.failedCount ? ` (${result.failedCount} failed)` : ''}.
            </div>
            {result.errors?.length > 0 && (
              <ul className="bulk-error-list">
                {result.errors.slice(0, 10).map((err, i) => (
                  <li key={i}>
                    Row {err.rowNumber}: {err.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}
