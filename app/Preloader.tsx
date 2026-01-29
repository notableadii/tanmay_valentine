"use client";

import { useEffect, useState } from "react";
import localFont from "next/font/local";
import { motion, AnimatePresence } from "framer-motion";

const theSeasons = localFont({
  src: "../public/The Seasons Regular.ttf",
  variable: "--font-seasons",
});

const ASSETS_TO_PRELOAD = [
  // Songs
  "/assets/songs/Sunsetz - Cigarettes After Sex.mp3",
  "/assets/songs/Sweet - Cigarettes After Sex.mp3",
  // Images
  "/3D Glass Flowers (8).png",
  "/3D Glass Flowers (19).png",
  "/assets/music assets/Vintage Vibes  Collage Art 35.png",
  // Videos
  "/assets/telegram_video.mp4",
  "/assets/telegram_video 2.mp4",
  "/assets/telegram_video 3.mp4",
  "/assets/telegram_video 4.mp4",
  "/assets/telegram_video 5.mp4",
  "/assets/telegram_video 6.mp4",
  "/assets/telegram_video 7.mp4",
  "/assets/telegram_video 8.mp4",
  "/assets/telegram_video 9.mp4",
  "/assets/telegram_video 10.mp4",
  "/assets/telegram_video 11.mp4",
];

export default function Preloader({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let loadedCount = 0;
    const total = ASSETS_TO_PRELOAD.length;

    const incrementLoad = () => {
      loadedCount++;
      const currentProgress = Math.round((loadedCount / total) * 100);
      setProgress(currentProgress);
      if (loadedCount >= total) {
        setTimeout(() => setLoaded(true), 800); // Small delay for smoothness
      }
    };

    ASSETS_TO_PRELOAD.forEach((src) => {
      if (src.endsWith(".mp4")) {
        // Preload Video
        const video = document.createElement("video");
        video.src = src;
        video.onloadeddata = incrementLoad;
        video.onerror = incrementLoad; // Proceed even if error
        video.load();
      } else if (src.endsWith(".mp3")) {
        // Preload Audio
        const audio = new Audio();
        audio.src = src;
        audio.oncanplaythrough = incrementLoad;
        audio.onerror = incrementLoad;
        audio.load();
      } else {
        // Preload Image
        const img = new Image();
        img.src = src;
        img.onload = incrementLoad;
        img.onerror = incrementLoad;
      }
    });
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        {!loaded && (
          <motion.div
            key="preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 1, ease: [0.76, 0, 0.24, 1] } }}
            className={`fixed inset-0 z-[9999] bg-[#6B1115] flex flex-col items-center justify-center ${theSeasons.className}`}
          >
            <div className="relative overflow-hidden">
                <motion.h1 
                    className="text-[#F8E7CE] text-8xl md:text-9xl tracking-tighter"
                    initial={{ y: 100 }}
                    animate={{ y: 0 }}
                    transition={{ duration: 0.8, ease: "backOut" }}
                >
                    {progress}%
                </motion.h1>
            </div>
            <motion.p 
                className="text-[#F8E7CE]/70 text-lg uppercase tracking-widest mt-4 font-articulat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                key={progress}
            >
                Loading Memories...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={loaded ? "opacity-100 transition-opacity duration-1000" : "opacity-0"}>
        {children}
      </div>
    </>
  );
}
