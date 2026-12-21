import React, {type ReactNode} from 'react';

export interface NWProps {
  children: ReactNode;
  /** Render bold text inside nowrap (handy around inline code where MDX `**` flanking rules are strict). */
  b?: boolean;
  bold?: boolean;
}

export default function NW({children, b, bold}: NWProps): JSX.Element {
  const content = b || bold ? <strong>{children}</strong> : children;
  return <span className="md-nowrap">{content}</span>;
}
