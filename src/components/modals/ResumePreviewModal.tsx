import React, { useState, useEffect } from 'react';
import { X, Download, ExternalLink, FileText, AlertCircle } from 'lucide-react';
import api from '../../services/api';
import { getCleanResumeDisplayName, resolveResumeUrl } from '../../services/jobService';

interface ResumePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  resumeUrl?: string | null;
  resumeName?: string | null;
}

export const ResumePreviewModal: React.FC<ResumePreviewModalProps> = ({
  isOpen,
  onClose,
  resumeUrl,
  resumeName,
}) => {
  const [loading, setLoading] = useState(false);
  const [previewKind, setPreviewKind] = useState<'pdf' | 'html' | 'error'>('pdf');
  const [docHtml, setDocHtml] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resolvedUrl = resolveResumeUrl(resumeUrl);
  const displayName =
    getCleanResumeDisplayName(resumeUrl, resumeName) || resumeName || 'Candidate_Resume.pdf';
  const isWordDoc = /\.(docx?|rtf)(\?|#|$)/i.test(displayName) || /\.(docx?|rtf)(\?|#|$)/i.test(resolvedUrl);

  useEffect(() => {
    if (!isOpen || !resolvedUrl) return;
    let active = true;

    const loadPreview = async () => {
      setLoading(true);
      setErrorMsg(null);
      setDocHtml('');

      try {
        const previewQuery = resolvedUrl.includes('?') ? `${resolvedUrl}&preview=true` : `${resolvedUrl}?preview=true`;
        // Strip leading /api when using the shared axios client whose baseURL is /api
        const apiPath = previewQuery.startsWith('/api/')
          ? previewQuery.slice(4)
          : previewQuery;

        const res = await api.get(apiPath);
        if (!active) return;

        if (res.data?.kind === 'html' && res.data?.html) {
          setPreviewKind('html');
          setDocHtml(res.data.html);
        } else {
          setPreviewKind('pdf');
        }
      } catch {
        if (!active) return;
        if (isWordDoc) {
          setPreviewKind('error');
          setErrorMsg('Unable to render inline document preview. Please use Download to open the file.');
        } else {
          // Fallback to direct inline PDF iframe
          setPreviewKind('pdf');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPreview();

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      active = false;
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, resolvedUrl, isWordDoc, onClose]);

  if (!isOpen || !resolvedUrl) return null;

  const downloadHref = resolvedUrl.includes('?') ? `${resolvedUrl}&download=true` : `${resolvedUrl}?download=true`;
  const openTabHref = isWordDoc
    ? resolvedUrl.includes('?')
      ? `${resolvedUrl}&preview=html`
      : `${resolvedUrl}?preview=html`
    : resolvedUrl;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-4xl h-[86vh] shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-[10px] shrink-0">
              {isWordDoc ? 'DOC' : 'PDF'}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {displayName}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Resume Document Preview
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={openTabHref}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Tab</span>
            </a>

            <a
              href={downloadHref}
              download={displayName}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Preview"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950 relative overflow-hidden">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <FileText className="w-8 h-8 animate-pulse text-indigo-500" />
              <p className="text-xs font-semibold">Loading resume preview...</p>
            </div>
          ) : previewKind === 'error' ? (
            <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-3">
              <AlertCircle className="w-10 h-10 text-amber-500" />
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {errorMsg || 'Unable to preview this document.'}
              </p>
              <a
                href={downloadHref}
                download={displayName}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700"
              >
                <Download className="w-4 h-4" />
                <span>Download Resume</span>
              </a>
            </div>
          ) : previewKind === 'html' ? (
            <iframe
              srcDoc={docHtml}
              sandbox=""
              title={displayName}
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <iframe
              src={resolvedUrl}
              title={displayName}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumePreviewModal;
