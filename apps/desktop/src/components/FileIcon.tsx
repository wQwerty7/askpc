import { Code2, FileImage, FileSpreadsheet, FileText, NotebookText, ScrollText } from './icons';
import type { FileKind } from '../types/search';

const icons = {
  pdf: ScrollText,
  doc: FileText,
  image: FileImage,
  code: Code2,
  note: NotebookText,
  sheet: FileSpreadsheet,
  other: FileText,
};

export function FileIcon({ kind }: { kind: FileKind }) {
  const Icon = icons[kind];
  return (
    <span className="file-icon" aria-hidden="true">
      <Icon size={18} strokeWidth={1.9} />
    </span>
  );
}
