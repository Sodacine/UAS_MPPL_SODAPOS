"use client";

import React, { useState } from "react";

interface MenuImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  onStatusChange?: (hasError: boolean) => void;
}

const FALLBACK_SRC = "/images/menu/default-dish.svg";

export function MenuImage({
  src,
  alt,
  className = "",
  onStatusChange,
}: MenuImageProps) {
  const normalized = src && src.trim() ? src.trim() : FALLBACK_SRC;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const displaySrc = failedSrc === normalized ? FALLBACK_SRC : normalized;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={displaySrc}
      alt={alt}
      className={className}
      onLoad={() => {
        if (failedSrc !== normalized) {
          onStatusChange?.(false);
        }
      }}
      onError={() => {
        if (normalized !== FALLBACK_SRC) {
          setFailedSrc(normalized);
          onStatusChange?.(true);
        }
      }}
    />
  );
}
