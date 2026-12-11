import React from 'react';
import { F1_CDN_FALLBACK } from '../modes/core/data/constants';

interface DriverAvatarProps {
  code: string;
  name: string;
  src?: string;
  number?: number;
  imgClassName?: string;
  fallbackClassName?: string;
}

export const DriverAvatar: React.FC<DriverAvatarProps> = ({
  code,
  name,
  src,
  number,
  imgClassName = 'h-full w-auto object-contain transition-transform duration-300 group-hover:scale-105 drop-shadow-md',
  fallbackClassName = 'w-14 h-14 rounded-full bg-slate-200 dark:bg-slate-800 items-center justify-center font-bold text-sm text-slate-700 dark:text-white',
}) => {
  return (
    <>
      <img
        src={src || `/f1/drivers/${code}.webp`}
        alt={name}
        className={imgClassName}
        onError={(e) => {
          const target = e.currentTarget;
          const cdn = F1_CDN_FALLBACK[code];
          if (cdn && target.src !== cdn) {
            target.src = cdn;
            return;
          }
          target.style.display = 'none';
          if (target.nextElementSibling) {
            (target.nextElementSibling as HTMLElement).style.display = 'flex';
          }
        }}
      />
      <div style={{ display: 'none' }} className={fallbackClassName}>
        {number !== undefined ? (
          <div className="flex flex-col items-center justify-center leading-tight">
            <span className="text-xl font-black">{number}</span>
            <span className="text-[10px] text-slate-500 uppercase font-mono">{code}</span>
          </div>
        ) : (
          code
        )}
      </div>
    </>
  );
};

export default DriverAvatar;
