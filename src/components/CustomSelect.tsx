"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check } from "lucide-react";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
  className?: string;
  surface?: "card" | "card-2";
  align?: "left" | "right";
  ariaLabel?: string;
}

interface MenuPos {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

export function CustomSelect<T extends string = string>({
  value,
  options,
  onChange,
  className = "",
  surface = "card-2",
  align = "left",
  ariaLabel,
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? options[0];

  const computePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const edgePad = 12;
    const safeBottomPad = 24;
    const estimatedHeight = Math.min(240, options.length * 40 + 16);

    const spaceBelow = vh - rect.bottom - safeBottomPad;
    const spaceAbove = rect.top - edgePad;
    const openUp = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const width = Math.max(160, Math.min(rect.width, vw - edgePad * 2));
    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.max(edgePad, Math.min(left, vw - width - edgePad));

    if (openUp) {
      setPos({
        bottom: vh - rect.top + 6,
        left,
        width,
        maxHeight: Math.max(120, Math.min(240, spaceAbove - 8)),
      });
    } else {
      setPos({
        top: rect.bottom + 6,
        left,
        width,
        maxHeight: Math.max(120, Math.min(240, spaceBelow - 8)),
      });
    }
  }, [align, options.length]);

  useEffect(() => {
    if (!open) return;
    computePosition();

    function handleOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function handleReposition() {
      computePosition();
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, computePosition]);

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full rounded-xl px-3 py-2 text-xs font-bold flex items-center justify-between gap-2 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
          surface === "card" ? "bl-card" : "bl-card-2"
        }`}
      >
        <span className="truncate">{selected?.label ?? value}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 bl-muted shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 text-emerald-400" : ""
          }`}
        />
      </button>

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="fixed z-[80] bl-card rounded-2xl p-1.5 shadow-2xl overflow-y-auto overscroll-contain"
            style={{
              top: pos.top,
              bottom: pos.bottom,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
            }}
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 transition-colors hover:bg-slate-500/10"
                  style={{
                    background: isSelected ? "var(--bl-accent-soft)" : "transparent",
                    color: isSelected ? "var(--bl-accent)" : "var(--bl-text)",
                  }}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
