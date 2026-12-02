/** Social media icons (brand colours) – used in the footer, the floating side strip and the mobile menu. */
import { useSite } from '../context/SiteContext';

export const SOCIAL_NAMES = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', twitter: 'X (Twitter)', youtube: 'YouTube' };
// X (Twitter) is no longer shown (client request, Dec 2026)
export const SOCIAL_ORDER = ['facebook', 'instagram', 'linkedin', 'youtube'];
export function SocialIcon({ name }) {
  if (name === 'instagram') {
    return (
      <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  const paths = {
    facebook: 'M14 8h3V4h-3c-2.8 0-4 1.7-4 4v2H7v4h3v8h4v-8h3l1-4h-4V8.5c0-.3.2-.5.5-.5z',
    linkedin: 'M4 9h4v12H4zM6 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm4 6h4v1.8c.6-1 1.9-2 3.9-2 4 0 4.1 2.7 4.1 6V21h-4v-5.4c0-1.4 0-3.1-1.9-3.1s-2.1 1.5-2.1 3V21h-4z',
    twitter: 'M4 4h4.5l4 5.5L17 4h3l-6 7 7 9h-4.5l-4.4-6L7 20H4l6.6-7.6z',
    youtube: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z',
  };
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={paths[name]} /></svg>
  );
}

/** Row of linked icons for every social account filled in under Admin → Settings → Social. */
export function SocialLinks({ className = '' }) {
  const { settings } = useSite();
  const social = settings.social || {};
  const keys = SOCIAL_ORDER.filter((k) => social[k]);
  if (!keys.length) return null;
  return (
    <div className={`socials ${className}`.trim()}>
      {keys.map((k) => (
        <a key={k} href={social[k]} target="_blank" rel="noopener noreferrer" aria-label={`Aspira Certifications on ${SOCIAL_NAMES[k]}`} title={SOCIAL_NAMES[k]} className={`soc soc--${k}`}><SocialIcon name={k} /></a>
      ))}
    </div>
  );
}
