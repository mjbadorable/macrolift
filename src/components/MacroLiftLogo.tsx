"use client";

import Image from "next/image";

interface MacroLiftLogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function MacroLiftLogo({ size = "md", className = "" }: MacroLiftLogoProps) {
  const dims =
    size === "sm"
      ? "w-8 h-8 rounded-xl"
      : size === "lg"
      ? "w-20 h-20 rounded-3xl"
      : "w-9 h-9 rounded-xl";

  const px = size === "sm" ? 32 : size === "lg" ? 80 : 36;

  return (
    <div
      className={`${dims} overflow-hidden shrink-0 flex items-center justify-center shadow-lg ${className}`}
      style={{ backgroundColor: "#0B0F14" }}
    >
      <Image
        src="/logo.jpg"
        alt="MacroLift logo"
        width={px}
        height={px}
        priority={size === "lg"}
        className="w-full h-full object-cover scale-110"
      />
    </div>
  );
}
