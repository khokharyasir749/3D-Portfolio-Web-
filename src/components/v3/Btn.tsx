import React from 'react';

interface Props {
  kind: 'hot' | 'light' | 'line' | 'dark';
  children: string;
  href?: string;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  /** opens in a new tab */
  away?: boolean;
  className?: string;
}

/** The one button of the site: a link or a button whose label rolls over on hover. */
export const Btn: React.FC<Props> = ({ kind, children, href, onClick, away, className = '' }) => {
  const label = (
    <span className="roll">
      <span data-label={children}>{children}</span>
    </span>
  );
  const cls = `btn btn-${kind} ${className}`;
  return href ? (
    <a className={cls} href={href} onClick={onClick} {...(away && { target: '_blank', rel: 'noreferrer' })}>
      {label}
    </a>
  ) : (
    <button className={cls} onClick={onClick}>
      {label}
    </button>
  );
};
