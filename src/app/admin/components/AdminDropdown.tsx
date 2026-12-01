"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import type { KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import clsx from "clsx";
import ChevronIcon from "/public/icons/chevron.svg";
import ChevronGreyIcon from "/public/icons/chevron_grey.svg";

export type DropdownOption = {
  value: string;
  label: string;
  iconSrc?: string;
};

type SortStrategy = "label" | "month" | "year-desc" | "none";
export type DropdownPlacement = "bottom" | "top" | "auto";

export default function AdminDropdown({
  label,
  options,
  placeholder,
  selected,
  onSelect,
  className = "",
  buttonClassName = "",
  onOpenChange,
  success = false,
  allowTyping = false,
  inputLength,
  digitsOnly = false,
  padWithZero = false,
  clearable = false,
  clearLabel = "Effacer",
  onClear,
  sortStrategy = "label",
  defaultScrollToValue,
  menuMaxHeightClassName = "max-h-[220px]",
  placement = "bottom",
  isAdmin,
}: {
  label: string;
  options: DropdownOption[];
  placeholder: string;
  selected: string;
  onSelect: (value: string) => void;
  className?: string;
  buttonClassName?: string;
  onOpenChange?: (open: boolean) => void;
  success?: boolean;
  allowTyping?: boolean;
  inputLength?: number;
  digitsOnly?: boolean;
  padWithZero?: boolean;
  clearable?: boolean;
  clearLabel?: string;
  onClear?: () => void;
  sortStrategy?: SortStrategy;
  defaultScrollToValue?: string;
  menuMaxHeightClassName?: string;
  placement?: DropdownPlacement;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const isPageAdmin =
    isAdmin ??
    (pathname?.startsWith("/admin") ||
      (typeof window !== "undefined" &&
        window.location.hostname.startsWith("admin.")));
  const focusRingClass = isPageAdmin ? "ring-[#5D6499]" : "ring-[#A1A5FD]";
  const focusRingOnFocusClass = isPageAdmin
    ? "focus:ring-[#5D6499]"
    : "focus:ring-[#A1A5FD]";
  const [open, setOpen] = useState(false);
  const [openUpwards, setOpenUpwards] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [typedValue, setTypedValue] = useState("");
  const [showBottomGradient, setShowBottomGradient] = useState(false);
  const [showTopGradient, setShowTopGradient] = useState(false);

  const sortedOptions = useMemo(() => {
    if (sortStrategy === "none") {
      return options;
    }

    if (sortStrategy === "month") {
      const monthOrder = [
        "01",
        "02",
        "03",
        "04",
        "05",
        "06",
        "07",
        "08",
        "09",
        "10",
        "11",
        "12",
      ];
      const getMonthIndex = (value: string) => {
        const index = monthOrder.indexOf(value);
        return index === -1 ? monthOrder.length : index;
      };

      return [...options].sort(
        (a, b) => getMonthIndex(a.value) - getMonthIndex(b.value)
      );
    }

    if (sortStrategy === "year-desc") {
      return [...options].sort((a, b) => Number(b.value) - Number(a.value));
    }

    return [...options].sort((a, b) =>
      a.label.localeCompare(b.label, "fr", { sensitivity: "base" })
    );
  }, [options, sortStrategy]);

  const isPlaceholder = selected === "";
  const isShowingPlaceholder = isPlaceholder && typedValue === "";
  const selectedOption = useMemo(
    () => sortedOptions.find((option) => option.value === selected),
    [selected, sortedOptions],
  );
  const selectedLabel = isPlaceholder
    ? placeholder
    : selectedOption?.label ?? placeholder;

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) {
      setTypedValue("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setOpenUpwards(false);
      return;
    }

    if (placement === "top") {
      setOpenUpwards(true);
      return;
    }

    if (placement === "auto") {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        if (spaceBelow < 250 && spaceAbove > spaceBelow) {
          setOpenUpwards(true);
        } else {
          setOpenUpwards(false);
        }
      }
      return;
    }

    setOpenUpwards(false);
  }, [open, placement]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        buttonRef.current?.blur();
      }
    };

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  // Définir bordure normale (hors succès)
  const defaultBorder =
    `border-[#D7D4DC] hover:border-[#C2BFC6] focus:border-transparent focus:ring-2 ${focusRingOnFocusClass}`;

  const maxInputLength = useMemo(() => {
    if (inputLength) {
      return inputLength;
    }
    return sortedOptions.reduce(
      (max, option) => Math.max(max, option.value.length),
      0
    );
  }, [inputLength, sortedOptions]);

  const commitValue = (raw: string) => {
    const directMatch = sortedOptions.find((option) => option.value === raw);
    if (directMatch) {
      onSelect(directMatch.value);
      return true;
    }

    if (padWithZero && digitsOnly && maxInputLength > 0) {
      const padded = raw.padStart(maxInputLength, "0");
      const paddedMatch = sortedOptions.find((option) => option.value === padded);
      if (paddedMatch) {
        onSelect(paddedMatch.value);
        return true;
      }
    }

    return false;
  };

  const updateTypedValue = (next: string) => {
    if (!allowTyping) {
      return;
    }

    let value = next;

    if (digitsOnly) {
      value = value.replace(/\D/g, "");
    }

    if (maxInputLength > 0) {
      value = value.slice(-maxInputLength);
    }

    if (value === "") {
      setTypedValue("");
      onSelect("");
      return;
    }

    if (maxInputLength > 0 && value.length >= maxInputLength) {
      const success = commitValue(value);
      setTypedValue(success ? "" : value);
      return;
    }

    if (commitValue(value)) {
      setTypedValue("");
      return;
    }

    setTypedValue(value);
  };

  useEffect(() => {
    if (!allowTyping) {
      return;
    }
    setTypedValue("");
  }, [allowTyping, selected]);

  useEffect(() => {
    if (open && listRef.current) {
      const targetValue = selected || defaultScrollToValue;
      if (targetValue) {
        const optionEl = listRef.current.querySelector<HTMLElement>(
          `[data-option-value="${targetValue}"]`
        );
        if (optionEl) {
          const list = listRef.current;
          const optionTop = optionEl.offsetTop;
          const optionHeight = optionEl.offsetHeight;
          const listHeight = list.clientHeight;
          list.scrollTop = Math.max(
            0,
            optionTop - listHeight / 2 + optionHeight / 2
          );
        }
      }

      const target = listRef.current;
      const isAtBottom =
        Math.abs(target.scrollHeight - target.scrollTop - target.clientHeight) <
        1;
      const isAtTop = target.scrollTop < 1;
      const hasScroll = target.scrollHeight > target.clientHeight;

      setShowBottomGradient(hasScroll && !isAtBottom);
      setShowTopGradient(hasScroll && !isAtTop);
    }
  }, [open, selected, defaultScrollToValue, sortedOptions]);

  const handleBlur = () => {
    if (!allowTyping) {
      return;
    }
    if (typedValue === "") {
      return;
    }
    const success = commitValue(typedValue);
    if (success) {
      setTypedValue("");
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!allowTyping) {
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      updateTypedValue(typedValue.slice(0, -1));
      return;
    }

    if (digitsOnly && !/^\d$/.test(event.key)) {
      return;
    }

    if (event.key.length === 1) {
      event.preventDefault();
      updateTypedValue(typedValue + event.key);
    }
  };

  const handleClear = () => {
    if (allowTyping) {
      setTypedValue("");
    }
    onSelect("");
    setOpen(false);
    buttonRef.current?.blur();
    onClear?.();
  };

  const renderOptionContent = (option: DropdownOption) => (
    <span className="flex items-center">
      {option.iconSrc && (
        <Image
          src={option.iconSrc}
          alt=""
          width={20}
          height={15}
          className="mr-[10px] shrink-0"
        />
      )}
      <span>{option.label}</span>
    </span>
  );

  return (
    <div
      className={`flex flex-col relative transition-all duration-300 ${open ? "z-30" : "z-0"} ${className}`}
      ref={containerRef}
    >
      {(label || (clearable && !isShowingPlaceholder)) && (
        <div className="flex items-center justify-between mb-[5px]">
          <span className="text-[16px] text-[#3A416F] font-bold">{label}</span>
          {clearable && !isShowingPlaceholder && (
            <button
              type="button"
              onClick={handleClear}
              className="text-[12px] mt-[3px] text-[#5D6494] font-semibold hover:text-[#3A416F] transition-colors"
            >
              {clearLabel}
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        ref={buttonRef}
        onClick={() => {
          if (open) {
            buttonRef.current?.blur();
          }
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={`
          h-[45px]
          border
          rounded-[5px]
          px-[15px]
          flex items-center
          justify-between
          text-[16px]
          font-semibold
          bg-white
          transition-colors duration-150
          focus:outline-none
          ${open ? `border-transparent ring-2 ${focusRingClass}` : (success ? `border-[#00D591] hover:border-[#00D591] focus:border-transparent focus:ring-2 ${focusRingOnFocusClass}` : defaultBorder)}
          ${buttonClassName}
        `}
      >
        <span
          className={`pr-[10px] truncate min-w-0 text-left ${isShowingPlaceholder ? "text-[#D7D4DC]" : "text-[#3A416F]"
            }`}
        >
          {allowTyping && typedValue !== ""
            ? typedValue
            : isShowingPlaceholder
              ? placeholder
              : renderOptionContent(
                selectedOption ?? {
                  value: selected,
                  label: selectedLabel,
                },
              )}
        </span>
        <Image
          src={isShowingPlaceholder ? ChevronGreyIcon : ChevronIcon}
          alt=""
          width={9}
          height={6}
          className="shrink-0 w-[9px] h-[6px]"
          style={{
            transform: open ? "rotate(-180deg)" : "rotate(0deg)",
            transition: "transform 0.2s ease",
            transformOrigin: "center 45%",
          }}
        />
      </button>

      {open && (
        <div
          className={clsx(
            "absolute left-0 w-full bg-white rounded-[5px] z-50 shadow-glift-hover overflow-hidden",
            openUpwards ? "bottom-full mb-[10px]" : "top-full mt-[10px]"
          )}
        >
          {/* Top Gradient */}
          <div
            className={`absolute top-0 left-0 right-[16px] h-[24px] bg-gradient-to-b from-white to-transparent pointer-events-none transition-opacity duration-200 z-10 ${showTopGradient ? "opacity-100" : "opacity-0"
              }`}
          />
          <div
            ref={listRef}
            className={`overflow-y-auto scrollable-dropdown py-1.5 ${menuMaxHeightClassName}`}
            onScroll={(e) => {
              const target = e.currentTarget;
              const isAtBottom =
                Math.abs(target.scrollHeight - target.scrollTop - target.clientHeight) < 1;
              const isAtTop = target.scrollTop < 1;
              const hasScroll = target.scrollHeight > target.clientHeight;

              const shouldShowBottom = hasScroll && !isAtBottom;
              const shouldShowTop = hasScroll && !isAtTop;

              if (shouldShowBottom !== showBottomGradient) {
                setShowBottomGradient(shouldShowBottom);
              }
              if (shouldShowTop !== showTopGradient) {
                setShowTopGradient(shouldShowTop);
              }
            }}
          >
            <div className="flex flex-col">
              {sortedOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  data-option-value={option.value}
                  onClick={() => {
                    onSelect(option.value);
                    setOpen(false);
                    buttonRef.current?.blur();
                  }}
                  className={`text-left text-[15px] font-semibold py-[7px] pl-[5px] pr-3 mx-[6px] rounded-[5px] hover:bg-[#FAFAFF] transition-colors duration-150 flex items-center ${
                    selected === option.value
                      ? "text-[#3A416F] font-bold"
                      : "text-[#5D6494] hover:text-[#3A416F]"
                  }`}
                >
                  {renderOptionContent(option)}
                </button>
              ))}
            </div>
          </div>
          {/* Bottom Gradient */}
          <div
            className={`absolute bottom-0 left-0 right-[16px] h-[24px] bg-gradient-to-t from-white to-transparent pointer-events-none transition-opacity duration-200 z-10 ${showBottomGradient ? "opacity-100" : "opacity-0"
              }`}
          />
        </div>
      )}
    </div>
  );
}
