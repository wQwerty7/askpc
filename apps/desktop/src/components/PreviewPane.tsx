import { ExternalLink, FolderOpen } from './icons';
import type { SearchResult } from '../types/search';
import { FileIcon } from './FileIcon';
import { HighlightText } from './HighlightText';
import { openFile, openFolder } from '../lib/api';

interface PreviewPaneProps {
  result?: SearchResult;
  query: string;
}

export function PreviewPane({ result, query }: PreviewPaneProps) {
  if (!result) {
    return (
      <section className="preview-pane empty-preview">
        <h2>Preview</h2>
        <p>Select a result to see the exact matching text.</p>
      </section>
    );
  }

  return (
    <section className="preview-pane" aria-label="File preview">
      <header className="preview-head">
        <FileIcon kind={result.kind} />
        <div>
          <h2>{result.title}</h2>
          <p>{result.path}</p>
        </div>
      </header>

      <dl className="preview-facts">
        <div>
          <dt>Location</dt>
          <dd>{result.location}</dd>
        </div>
        <div>
          <dt>Modified</dt>
          <dd>{result.changed}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>{result.size}</dd>
        </div>
      </dl>

      <div className="preview-paper" aria-label="Matching text">
        {result.preview.map((line, index) => (
          <p className={index === result.matchLine ? 'preview-line match' : 'preview-line'} key={`${line}-${index}`}>
            <span>{index + 1}</span>
            <HighlightText text={line || ' '} query={query} />
          </p>
        ))}
      </div>

      <div className="preview-actions">
        <button className="primary-action" type="button" onClick={() => void openFile(result.path)}>
          <ExternalLink size={16} /> Open file
        </button>
        <button className="secondary-action" type="button" onClick={() => void openFolder(result.path)}>
          <FolderOpen size={16} /> Open folder
        </button>
      </div>
    </section>
  );
}
