import React from 'react';

export function LinkedInIcon({ size = 22, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="24" height="24" rx="5.5" fill="#0A66C2" />
      <path
        fill="#ffffff"
        d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z"
      />
    </svg>
  );
}

export function InstagramIcon({ size = 22, className = '', idSuffix = 'global' }) {
  const gradId = `ig-grad-${idSuffix}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </linearGradient>
      </defs>
      <rect width="24" height="24" rx="5.5" fill={`url(#${gradId})`} />
      <rect
        x="4.25"
        y="4.25"
        width="15.5"
        height="15.5"
        rx="4.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.75"
      />
      <circle cx="12" cy="12" r="3.75" fill="none" stroke="#ffffff" strokeWidth="1.75" />
      <circle cx="16.5" cy="7.5" r="1.15" fill="#ffffff" />
    </svg>
  );
}

export function XTwitterIcon({ size = 22, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect
        width="24"
        height="24"
        rx="5.5"
        fill="#000000"
        stroke="rgba(255, 255, 255, 0.25)"
        strokeWidth="1"
      />
      <g transform="translate(4, 4) scale(0.6667)">
        <path
          fill="#ffffff"
          d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"
        />
      </g>
    </svg>
  );
}

export function WhatsAppIcon({ size = 22, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="24" height="24" rx="5.5" fill="#25D366" />
      <g transform="translate(4, 4) scale(0.6667)">
        <path
          fill="#ffffff"
          d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.889-9.885 9.889m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
        />
      </g>
    </svg>
  );
}

export function FacebookIcon({ size = 22, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="24" height="24" rx="5.5" fill="#1877F2" />
      <path
        fill="#ffffff"
        d="M15.117 8.008V6.156c0-.853.567-1.05 1.01-1.05h1.83V2.05L15.44 2C12.65 2 12 3.738 12 5.922v2.086H9.5v3.134H12V22h3.917V11.142h2.825l.37-3.134h-3.995z"
      />
    </svg>
  );
}

export const ORYENZA_SOCIAL_LINKS = {
  linkedIn: 'https://www.linkedin.com/company/oryenza/',
  instagram: 'https://www.instagram.com/oryenza.talent?utm_source=ig_web_button_share_sheet&cplk=ZDNlZDc0MzIxNw==',
  xTwitter: 'https://x.com/OryenzaTalent',
  whatsappCommunity: 'https://chat.whatsapp.com/LWswD7SeIf22btGoNETsLw',
  whatsappDirect: 'https://wa.me/918200057027?text=Hello%20Oryenza%20Team%2C%20I%20would%20like%20to%20discuss%20hiring%20requirements%20for%20my%20company.',
  facebook: 'https://facebook.com/share/1E6GSDVZvw/'
};
