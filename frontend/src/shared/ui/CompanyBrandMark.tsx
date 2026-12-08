import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAmazon, faApple, faMeta, faMicrosoft, faSalesforce, faTesla,
} from '@fortawesome/free-brands-svg-icons';
import {
  siGoogle, siIntel, siNetflix,
  type SimpleIcon,
} from 'simple-icons';

const simpleBrands: Record<string, SimpleIcon> = {
  Google: siGoogle,
  Netflix: siNetflix,
  Intel: siIntel,
};

const fontAwesomeBrands: Record<string, IconDefinition> = {
  Microsoft: faMicrosoft,
  Amazon: faAmazon,
  Apple: faApple,
  Meta: faMeta,
  Tesla: faTesla,
  Salesforce: faSalesforce,
};

const fontAwesomeBrandColors: Record<string, string> = {
  Microsoft: '#737373', Amazon: '#ff9900', Apple: '#000000', Meta: '#0866ff',
  Tesla: '#e82127', Salesforce: '#00a1e0',
};

const wordmarkColors: Record<string, string> = {
  IBM: '#1f70c1',
  Oracle: '#c74634',
  Adobe: '#e2231a',
};

export function CompanyBrandMark({ name }: { name: string }) {
  const simpleBrand = simpleBrands[name];
  if (simpleBrand) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-9 w-9" fill={`#${simpleBrand.hex}`}>
        <path d={simpleBrand.path} />
      </svg>
    );
  }

  const fontAwesomeBrand = fontAwesomeBrands[name];
  if (fontAwesomeBrand) {
    return <FontAwesomeIcon aria-hidden="true" icon={fontAwesomeBrand} className="h-9 w-9" style={{ color: fontAwesomeBrandColors[name] }} />;
  }

  return <span aria-hidden="true" className="text-xl font-black tracking-tight" style={{ color: wordmarkColors[name] ?? '#334155' }}>{name}</span>;
}
