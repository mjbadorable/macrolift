"use client";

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

  return (
    <div
      className={`${dims} overflow-hidden shrink-0 flex items-center justify-center shadow-lg ${className}`}
      style={{ backgroundColor: "#0B0F14" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.jpg"
        alt="MacroLift logo"
        className="w-full h-full object-cover scale-110"
      />
    </div>
  );
}
