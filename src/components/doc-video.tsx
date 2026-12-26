"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { resolveLocale } from "@/lib/i18n";
import { getMessages } from "@/lib/messages";
import {
  closedTransform,
  measureFlip,
  openTransform,
  type FlipGeometry,
} from "@/lib/video-zoom";

const DURATION_MS = 300;

export function DocVideo({
  src,
  alt = "",
  width,
  height,
  ...rest
}: {
  src: string;
  alt?: string;
  width?: number;
  height?: number;
}) {
  const { locale } = useI18n();
  const { video: copy } = getMessages(resolveLocale(locale));
  const videoRef = useRef<HTMLVideoElement>(null);
  const zoomRef = useRef<HTMLVideoElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const knownLandscape =
    typeof width === "number" && typeof height === "number"
      ? width >= height
      : null;
  const [isLandscape, setIsLandscape] = useState<boolean | null>(knownLandscape);
  const [flip, setFlip] = useState<FlipGeometry | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isShown, setIsShown] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [resumeAt, setResumeAt] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const measure = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setIsLandscape(video.videoWidth >= video.videoHeight);
      }
    };

    const ensurePlaying = () => {
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
      const played = video.play();
      if (played && typeof played.catch === "function") {
        played.catch(() => {
          /* autoplay blocked */
        });
      }
    };

    if (video.readyState >= 1) measure();
    ensurePlaying();
    video.addEventListener("loadeddata", ensurePlaying);
    return () => video.removeEventListener("loadeddata", ensurePlaying);
  }, []);

  const close = () => {
    setIsOpen(false);
    setIsShown(false);
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setIsMounted(false), DURATION_MS + 50);
    triggerRef.current?.focus();
  };

  const open = () => {
    const inline = videoRef.current;
    const next = inline ? measureFlip(inline) : null;
    if (!next || !inline) return;

    if (closeTimer.current) clearTimeout(closeTimer.current);
    setResumeAt(inline.currentTime);
    setFlip(next);
    setIsMounted(true);
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    void zoomRef.current?.getBoundingClientRect();
    const raf = requestAnimationFrame(() => setIsShown(true));
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const previousOverflow = document.body.style.overflow;
    const previousWidth = document.body.style.width;
    const { clientWidth } = document.body;
    document.body.style.overflow = "hidden";
    if (clientWidth > 0) document.body.style.width = `${clientWidth}px`;
    document.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.width = previousWidth;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  const videoClass =
    isLandscape === true
      ? "mx-auto block w-[95%] max-w-3xl rounded-xl"
      : "mx-auto block w-4/5 max-w-md rounded-xl sm:w-2/5";

  const transition = `transition duration-[300ms] ease-[cubic-bezier(0.25,0.1,0.25,1)] motion-reduce:duration-[0.01ms]`;

  return (
    <>
      <span className="block text-center">
        <span
          ref={triggerRef}
          role="button"
          tabIndex={0}
          aria-label={alt ? copy.zoomWithAlt(alt) : copy.zoomFallback}
          onClick={open}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              open();
            }
          }}
          className="block cursor-zoom-in rounded-xl outline-offset-4"
        >
          <video
            {...rest}
            ref={videoRef}
            src={src}
            width={width}
            height={height}
            aria-label={alt || undefined}
            autoPlay
            loop
            muted
            playsInline
            controls={false}
            disablePictureInPicture
            controlsList="nodownload nofullscreen noremoteplayback"
            preload="auto"
            onLoadedMetadata={(event) => {
              const video = event.currentTarget;
              if (video.videoWidth > 0) {
                setIsLandscape(video.videoWidth >= video.videoHeight);
              }
            }}
            style={{ visibility: isMounted ? "hidden" : undefined }}
            className={videoClass}
          />
        </span>
      </span>

      {isMounted &&
        flip &&
        createPortal(
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={alt || copy.previewLabel}
            tabIndex={-1}
            onClick={close}
            className={`fixed inset-0 z-50 overflow-hidden outline-none ${
              isShown ? "" : "pointer-events-none"
            }`}
          >
            <div
              aria-hidden="true"
              className={`absolute inset-0 ${transition}`}
              style={{
                backgroundColor: isShown
                  ? "var(--color-fd-background)"
                  : "transparent",
              }}
            />
            <video
              ref={zoomRef}
              src={src}
              aria-label={alt || undefined}
              autoPlay
              loop
              muted
              playsInline
              controls={false}
              disablePictureInPicture
              controlsList="nodownload nofullscreen noremoteplayback"
              onLoadedMetadata={(event) => {
                if (resumeAt > 0) event.currentTarget.currentTime = resumeAt;
              }}
              style={{
                position: "absolute",
                left: flip.left,
                top: flip.top,
                width: flip.width,
                height: flip.height,
                transformOrigin: "0 0",
                transform: isShown
                  ? openTransform(flip)
                  : closedTransform(flip),
              }}
              className={`cursor-zoom-out rounded-xl ${transition}`}
            />
          </div>,
          document.body,
        )}
    </>
  );
}
