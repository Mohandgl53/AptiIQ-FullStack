import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAmazon, faSalesforce,
} from '@fortawesome/free-brands-svg-icons';
import {
  siApple, siGoogle, siIntel, siMeta, siNetflix, siTesla,
  type SimpleIcon,
} from 'simple-icons';

const simpleBrands: Record<string, SimpleIcon> = {
  Google: siGoogle,
  Apple: siApple,
  Meta: siMeta,
  Netflix: siNetflix,
  Tesla: siTesla,
  Intel: siIntel,
};

const fontAwesomeBrands: Record<string, IconDefinition> = {
  Amazon: faAmazon,
  Salesforce: faSalesforce,
};

const fontAwesomeBrandColors: Record<string, string> = {
  Microsoft: '#5E5E5E', Amazon: '#FF9900', Salesforce: '#00A1E0',
};

export function CompanyBrandMark({ name }: { name: string }) {
  if (name === 'YouTube') {
    return <svg aria-hidden="true" viewBox="0 0 48 34" className="h-9 w-auto" role="presentation"><rect x="1" y="1" width="46" height="32" rx="9" fill="#FF0033" /><path d="M20 10.5v13l11-6.5-11-6.5Z" fill="#fff" /></svg>;
  }

  if (name === 'Microsoft') {
    return <svg aria-hidden="true" viewBox="0 0 48 48" className="h-9 w-9" role="presentation"><rect x="3" y="3" width="19" height="19" fill="#F25022"/><rect x="26" y="3" width="19" height="19" fill="#7FBA00"/><rect x="3" y="26" width="19" height="19" fill="#00A4EF"/><rect x="26" y="26" width="19" height="19" fill="#FFB900"/></svg>;
  }

  if (name === 'IBM') {
    return <svg aria-hidden="true" viewBox="0 0 48 30" className="h-9 w-12" role="presentation">
      <defs><mask id="ibm-wordmark-mask"><rect width="48" height="30" fill="black"/><text x="24" y="23" textAnchor="middle" fontFamily="Arial, sans-serif" fontSize="25" fontWeight="700" letterSpacing="-1" fill="white">IBM</text></mask></defs>
      <rect width="48" height="30" fill="#1261FE" mask="url(#ibm-wordmark-mask)" />
      <g stroke="#fff" strokeWidth="1.2" mask="url(#ibm-wordmark-mask)">{[5, 8, 11, 14, 17, 20, 23, 26].map((y) => <path key={y} d={`M0 ${y}h48`} />)}</g>
    </svg>;
  }

  if (name === 'Oracle') return <span aria-hidden="true" className="text-lg font-medium tracking-[-0.07em] text-[#C74634]">ORACLE</span>;
  if (name === 'Adobe') return <span aria-hidden="true" className="text-xl font-black tracking-[-0.06em] text-[#E2231A]">Adobe</span>;

  const simpleBrand = simpleBrands[name];
  if (simpleBrand) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-9 w-9" fill={`#${simpleBrand.hex}`} role="presentation">
        <path d={simpleBrand.path} />
      </svg>
    );
  }

  const fontAwesomeBrand = fontAwesomeBrands[name];
  if (fontAwesomeBrand) {
    return <FontAwesomeIcon aria-hidden="true" icon={fontAwesomeBrand} className="h-9 w-9" style={{ color: fontAwesomeBrandColors[name] }} />;
  }

  return <span aria-hidden="true" className="text-xl font-bold tracking-tight text-slate-700">{name}</span>;
}
