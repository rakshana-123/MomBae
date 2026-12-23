import React from 'react';
import { Heart } from 'lucide-react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({ label = 'Loading MomBae...' }) => {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-[#51454B]">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#FCE4EC]">
        <Heart className="h-6 w-6 animate-pulse fill-[#E88EAD] text-[#E88EAD]" />
      </div>
      <p className="text-sm font-medium text-[#51454B]/80">{label}</p>
    </div>
  );
};
