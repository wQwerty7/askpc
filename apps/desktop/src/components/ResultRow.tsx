import type { MouseEvent } from 'react';
import type { SearchResult } from '../types/search';
import type { ContextMenuState } from './ContextMenu';
import { FileIcon } from './FileIcon';
import { HighlightText } from './HighlightText';

interface ResultRowProps {
  result: SearchResult;
  query: string;
  selected: boolean;
  onSelect: () => void;
  onContextMenu: (menu: ContextMenuState) => void;
}

export function ResultRow({ result, query, selected, onSelect, onContextMenu }: ResultRowProps) {
  function handleContextMenu(event: MouseEvent) {
    event.preventDefault();
    onSelect();
    onContextMenu({ x: event.clientX, y: event.clientY, title: result.title, path: result.path });
  }

  return (
    <button
      className={selected ? 'result-row selected' : 'result-row'}
      type="button"
      onClick={onSelect}
      onContextMenu={handleContextMenu}
      aria-pressed={selected}
    >
      <FileIcon kind={result.kind} />
      <span className="result-main">
        <strong>{result.title}</strong>
        <span className="result-snippet">
          <HighlightText text={result.snippet} query={query} />
        </span>
        <span className="result-path">{result.path}</span>
      </span>
      <span className="result-side">
        <span className="result-location">{result.location}</span>
        <span>{result.changed}</span>
        <span>{result.size}</span>
      </span>
    </button>
  );
}
