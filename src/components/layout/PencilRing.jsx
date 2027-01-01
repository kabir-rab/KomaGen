import { useMemo } from 'react';
import { ringMarkup } from '../../features/ring.js';

/** The pencil loader for React screens. The markup is ours, never user text. */
export default function PencilRing({ size, progress = null, center = '' }) {
  const html = useMemo(() => ringMarkup({ size, progress, center }), [size, progress, center]);
  return <span className="inline-flex" dangerouslySetInnerHTML={{ __html: html }} />;
}
