"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [isExiting, setIsExiting] = useState(false);

  const handleNext = () => {
    setIsExiting(true);
    setTimeout(() => {
      router.push("/home");
    }, 1000); // Wait for exit animation
  };

  // Fix TS inference for easing array
  const EASE = [0.22, 1, 0.36, 1] as const;

  const contentVariants = {
    enter: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
    exit: { opacity: 0, y: -20, filter: "blur(10px)", transition: { duration: 0.8, ease: EASE } }
  };

  const flowerVariants = {
    enter: { opacity: 1, transition: { duration: 1.5, delay: 0.5 } },
    exit: { opacity: 0, transition: { duration: 0.8, ease: "easeInOut" } }
  };

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center gap-8 relative overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={isExiting ? "exit" : "enter"}
        variants={contentVariants}
        className="relative z-10 flex flex-col items-center justify-center gap-5 md:gap-8"
      >
        <motion.h1 
          className="text-4xl md:text-6xl text-center px-4"
        >
          Happy Valentines Day...
        </motion.h1>
        
        <div className="flex flex-col items-center gap-2 md:gap-4">
          <p className="text-2xl md:text-3xl opacity-90 font-light font-articulat mb-1 md:mb-2">To My dearest</p>
          <p className="text-3xl md:text-5xl text-center">Priyanshi (piplup)</p>
        </div>

        <motion.button 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleNext}
          className="mt-8 px-10 py-3 rounded-full border border-[var(--foreground)] text-[var(--foreground)] hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-colors duration-500 ease-out uppercase tracking-widest text-sm font-articulat cursor-heart"
        >
          Next
        </motion.button>
      </motion.div>

      {/* Decorative Flowers */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={isExiting ? "exit" : "enter"}
        variants={flowerVariants}
        className="fixed bottom-0 left-0 w-[35vw] md:w-[25vw] lg:w-[20vw] pointer-events-none select-none z-0"
      >
        <Image
          src="/3D Glass Flowers (8).png"
          alt="Decorative Flower Left"
          width={800}
          height={800}
          className="w-full h-auto object-contain translate-y-[10%]"
          priority
        />
      </motion.div>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={isExiting ? "exit" : "enter"}
        variants={flowerVariants}
        className="fixed bottom-0 right-0 w-[35vw] md:w-[25vw] lg:w-[20vw] pointer-events-none select-none z-0"
      >
        <Image
          src="/3D Glass Flowers (19).png"
          alt="Decorative Flower Right"
          width={800}
          height={800}
          className="w-full h-auto object-contain translate-y-[10%]"
          priority
        />
      </motion.div>
    </main>
  );
}
