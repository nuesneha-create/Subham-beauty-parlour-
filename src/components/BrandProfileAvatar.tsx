import { useState } from 'react';
import { PARLOUR_INFO } from '../data/catalog.ts';

interface BrandProfileAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'board';
  shape?: 'circle' | 'frame';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandProfileAvatarProps['size']>, string> = {
  sm: 'w-10 h-10',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
  board: 'w-full aspect-[16/10]',
};

export function BrandProfileAvatar({
  size = 'md',
  shape = 'circle',
  className = '',
}: BrandProfileAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-xl';

  if (imgError) {
    return (
      <div
        role="img"
        aria-label={`${PARLOUR_INFO.name} crest`}
        className={`${SIZE_CLASSES[size]} ${shapeClass} border border-[#C8A97E]/60 bg-[#F2EFEA] text-[#6B214A] flex flex-col items-center justify-center shrink-0 select-none ${className}`}
      >
        <span className="font-display font-semibold tracking-wide text-base">
          SB
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${shapeClass} overflow-hidden border border-[#C8A97E]/70 bg-[#FAF9F7] shadow-sm shrink-0 ${className}`}
    >
      <img
        src={PARLOUR_INFO.profileImage}
        alt="Subham Beauty Parlour & Bridal Studio official crest"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover object-center"
      />
    </div>
  );
}
