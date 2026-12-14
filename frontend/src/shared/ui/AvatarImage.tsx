import { useState } from 'react';
import { AppIcon } from './AppIcon';

interface AvatarImageProps {
  src?: string | null;
  alt?: string;
  className?: string;
  fallbackSize?: number;
  fallbackClassName?: string;
}

export function AvatarImage({ src, alt = '', className = 'h-full w-full object-cover', fallbackSize = 23, fallbackClassName }: AvatarImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) return <AppIcon glyph="user" size={fallbackSize} className={fallbackClassName} />;

  return <img src={src} alt={alt} className={className} onError={() => setFailedSrc(src)} />;
}
