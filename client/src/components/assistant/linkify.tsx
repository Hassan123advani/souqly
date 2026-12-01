import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

/**
 * Turns in-app paths written in answers (e.g. "/account/orders") into links. A path must start a word
 * (after a space or bracket), so prices like "Rs 500/month" stay plain text.
 */
const PATH = /((?<=^|[\s(“"'])\/[a-z][a-z0-9-]*(?:\/[A-Za-z0-9-]+)*(?:\?[A-Za-z0-9=&%+-]+)?)/g;

export function linkifyPaths(text: string, onNavigate?: () => void): ReactNode {
  return text.split(PATH).map((part, i) =>
    i % 2 === 1 ? (
      <Link key={i} to={part} onClick={onNavigate} className="font-semibold text-primary-700 underline decoration-primary-300 underline-offset-2 hover:decoration-primary-700">
        {part}
      </Link>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}
