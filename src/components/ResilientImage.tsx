import { useState } from 'react';
import { Wind } from 'lucide-react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTitle = 'Serena',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#e6efea] via-[#dce6e2] to-[#cfddd8] dark:from-[#1b2b26] dark:via-[#16231f] dark:to-[#111b18] text-[#2d5e52] dark:text-[#6eb39f] ${className}`}
      >
        <Wind className="w-8 h-8 opacity-60 mb-2" strokeWidth={1.5} />
        <span className="font-display text-sm opacity-75">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
