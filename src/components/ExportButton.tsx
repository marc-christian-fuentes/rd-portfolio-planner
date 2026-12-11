/**
 * "Download Excel model": one gold button, no pop-up, same as the other
 * published models. Downloads the projects passed in (the ones on screen)
 * as a banker-style workbook: Cover, Summary and one ROI sheet per project.
 */
import { useState } from 'react';
import { downloadRoiWorkbook } from '../data/excel';
import { effectiveModel, rateIndexFor, useApp } from '../store';

export function DownloadModelButton({ projectIds }: { projectIds: string[] }) {
  const roiModels = useApp((s) => s.roiModels);
  const exportable = projectIds.filter((id) => roiModels[id]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const run = async () => {
    setBusy(true);
    setMessage('');
    try {
      const state = useApp.getState();
      const count = await downloadRoiWorkbook(exportable, { ...state, rateIndex: (id) => rateIndexFor(state, id) }, effectiveModel);
      if (!count) setMessage('Nothing to download: none of these projects has an ROI model.');
    } catch {
      setMessage('The download didn’t work. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      {message && (
        <span className="text-[12px] text-navy-600" role="status">
          {message}
        </span>
      )}
      <button
        onClick={run}
        disabled={busy || exportable.length === 0}
        title={exportable.length === 0 ? 'None of these projects has an ROI model yet.' : undefined}
        className="inline-flex items-center gap-2 rounded border border-gold bg-gold px-4 py-2 text-[13.5px] font-semibold tracking-[.02em] text-white hover:border-gold-dark hover:bg-gold-dark disabled:opacity-55"
      >
        {busy ? 'Building workbook…' : '⬇ Download Excel model'}
      </button>
    </span>
  );
}
