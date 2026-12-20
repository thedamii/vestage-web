const socialIcons: Record<string, React.ReactNode> = {
  Email: <g fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/></g>,
  Facebook: <path fill="currentColor" d="M14 22v-9h3l.5-3H14V8.2c0-1 .4-1.7 1.8-1.7H18V3.4c-.7-.1-1.8-.2-2.9-.2C12 3.2 10 5.1 10 8.3V10H7v3h3v9z" />,
  Instagram: <g fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.9" r="1" fill="currentColor" stroke="none" />
  </g>,
  LinkedIn: <path fill="currentColor" d="M4 9h3.3v12H4zm1.65-5.4A1.94 1.94 0 1 1 5.64 7.5a1.94 1.94 0 0 1 .01-3.9zM10 9h3.2v1.6A4.2 4.2 0 0 1 16.8 8.7c3.6 0 4.2 2.4 4.2 5.5V21h-3.4v-6.2c0-1.5 0-3.1-2-3.1s-2.3 1.5-2.3 3V21H10z" />,
};

export default function SocialLinks({links}: {links: {label:string; href:string}[]}) {
  return <div className="socialLinks">
    {links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={link.label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{socialIcons[link.label]}</svg>
    </a>)}
  </div>;
}
