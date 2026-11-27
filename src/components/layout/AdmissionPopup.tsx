"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { X } from "lucide-react";

const STORAGE_KEY = "sps_admission_popup_seen_2027_28";
const AUTO_CLOSE_SECONDS = 10;

export default function AdmissionPopup() {
  const [isOpen, setIsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_CLOSE_SECONDS);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!pathname) return;
    // Do not show on admin portal or if already on the admission form page
    if (pathname.startsWith("/admin") || pathname.startsWith("/admission-form-2027-28")) {
      return;
    }

    try {
      const alreadySeen = sessionStorage.getItem(STORAGE_KEY);
      if (!alreadySeen) {
        sessionStorage.setItem(STORAGE_KEY, "1");
        setIsOpen(true);
      }
    } catch {
      // Ignore storage access errors in restricted browsers
    }
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;

    const countdownInterval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(countdownInterval);
          setIsOpen(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearInterval(countdownInterval);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(false);
  };

  const handleBannerClick = () => {
    setIsOpen(false);
    router.push("/admission-form-2027-28");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-label="SPS Global School Admission Open 2027-28"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-2xl overflow-hidden shadow-2xl border-2 border-white/80 bg-white cursor-pointer group"
        onClick={(e) => {
          e.stopPropagation();
          handleBannerClick();
        }}
      >
        {/* Close (Cross) Icon */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close admission popup"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#A50026] text-[#242424] hover:text-white shadow-lg flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Auto-close timer badge */}
        <div className="absolute bottom-3 right-3 z-20 bg-black/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full pointer-events-none">
          Closing in {secondsLeft}s
        </div>

        {/* Clickable Admission Banner */}
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/10]">
          <Image
            src="/images/banners/admission-popup-2027-28-v2.jpg"
            alt="SPS Global School Admission Open Session 2027-28 - Apply Now"
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover group-hover:scale-[1.01] transition-transform duration-300"
            priority
          />
        </div>
      </div>
    </div>
  );
}
