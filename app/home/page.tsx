"use client";

import { motion, useSpring, useTransform, animate } from "framer-motion";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import confetti from "canvas-confetti";
import { sendDiscordMessage } from "../actions";
import { useRouter } from "next/navigation";
import { useAudio } from "../AudioContext";

// Constants
const START_DATE = new Date("2025-12-12T00:00:00");
const HEART_RATE_BPM = 75; // Average heartbeat

export default function HomePage() {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  /* eslint-disable react-hooks/exhaustive-deps */
  const [showDetails, setShowDetails] = useState(false);
  const [now, setNow] = useState(new Date());

  // Motion values for counters
  const daysSpring = useSpring(0, { stiffness: 50, damping: 20 });
  const displayDays = useTransform(daysSpring, (latest) => Math.floor(latest));

  // --- Scratch Card Handlers ---
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const fadeOutTriggered = useRef(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [comment, setComment] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendingStatus, setSendingStatus] = useState<"idle" | "success" | "error">("idle");
  const [noBtnPos, setNoBtnPos] = useState<{ top: string; left: string } | null>(null);
  const [isRevealed, setIsRevealed] = useState(false);
  
  // Audio (Global Context)
  const { audioRef, isPlaying, togglePlay, setIsPlaying } = useAudio();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#A68A64"; 
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.font = "20px monospace"; 
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("SCRATCH HERE", canvas.width / 2, canvas.height / 2);
      }
    }
  }, []);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    let clientX, clientY;
    
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const checkScratchCompletion = () => {
    if (fadeOutTriggered.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imageData.data;
    let transparentPixels = 0;
    const totalPixels = pixels.length / 4;

    for (let i = 0; i < pixels.length; i += 4 * 10) { 
      if (pixels[i + 3] < 128) { 
        transparentPixels++; 
      }
    }

    const percentage = (transparentPixels / (totalPixels / 10)) * 100;
    
    if (percentage > 40) { 
      fadeOutTriggered.current = true;
      setIsRevealed(true);
      gsap.to(canvas, {
        opacity: 0,
        duration: 0.8,
        ease: "power2.out",
        onComplete: () => {
          canvas.style.pointerEvents = "none";
        }
      });
    }
  };

  const startDrawing = () => setIsDrawing(true);
  const stopDrawing = () => {
    setIsDrawing(false);
    checkScratchCompletion();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || fadeOutTriggered.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      const { x, y } = getPos(e);
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 60, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handleYes = () => {
    // 1. Trigger Confetti
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

    const interval: any = setInterval(function() {
      const timeLeft = animationEnd - Date.now();

      if (timeLeft <= 0) {
        return clearInterval(interval);
      }

      const particleCount = 50 * (timeLeft / duration);
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
      });
      confetti({
        ...defaults,
        particleCount,
        origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
      });
    }, 250);

    // 2. Transition State
    setIsSuccess(true);
  };

  const handleNo = () => {
    // Move Button to safe zones (avoiding center where card is)
    // 0: Top, 1: Bottom, 2: Left, 3: Right
    const side = Math.floor(Math.random() * 4);
    let newTop = 0, newLeft = 0;
    
    switch(side) {
        case 0: // Top (5-20%)
            newTop = Math.random() * 15 + 5; 
            newLeft = Math.random() * 90 + 5;
            break;
        case 1: // Bottom (80-95%)
            newTop = Math.random() * 15 + 80; 
            newLeft = Math.random() * 90 + 5;
            break;
        case 2: // Left (5-20%)
            newTop = Math.random() * 90 + 5;
            newLeft = Math.random() * 15 + 5; 
            break;
        case 3: // Right (80-95%)
            newTop = Math.random() * 90 + 5;
            newLeft = Math.random() * 15 + 80; 
            break;
    }
    
    setNoBtnPos({ top: `${newTop}%`, left: `${newLeft}%` });

    // 2. Send Webhook (Fire and forget)
    sendDiscordMessage("The user clicked No 😢");
  };

  const handleCommentSubmit = async () => {
    if (!comment.trim()) return;
    setIsSending(true);
    setSendingStatus("idle");

    const res = await sendDiscordMessage(comment);
    
    setIsSending(false);
    if (res.success) {
      setSendingStatus("success");
      setComment("");
      setTimeout(() => {
        router.push("/");
      }, 2000);
    } else {
      setSendingStatus("error");
    }
  };

  // --- Counter Logic ---
  useEffect(() => {
    // 1. Calculate stats logic for initial animation target
    const currentForCalc = new Date();
    const diff = currentForCalc.getTime() - START_DATE.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    
    // 2. Animate Days on mount
    const controls = animate(daysSpring, days, {
      duration: 2,
      onComplete: () => setShowDetails(true),
    });

    // 3. Live timer for heartbeats/seconds
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      controls.stop();
      clearInterval(timer);
    };
  }, []); // Run once on mount

  // Derived calculations for live updates
  const diffTime = now.getTime() - START_DATE.getTime();
  const totalHours = Math.floor(diffTime / (1000 * 60 * 60));
  const totalHeartbeats = Math.floor((diffTime / 1000 / 60) * HEART_RATE_BPM);

  // --- GSAP Scroll Animation Logic ---
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    
    // Slight delay to ensure DOM is fully rendered
    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray(".gsap-section") as HTMLElement[];
      const panelsToAnimate = panels.slice(0, -1);

      panelsToAnimate.forEach((panel) => {
        const innerpanel = panel.querySelector(".section-inner") as HTMLElement;
        if (!innerpanel) return;

        const panelHeight = innerpanel.offsetHeight;
        const windowHeight = window.innerHeight;
        const difference = panelHeight - windowHeight;

        // ratio for fake scrolling
        const fakeScrollRatio = difference > 0 ? (difference / (difference + windowHeight)) : 0;

        if (fakeScrollRatio) {
          panel.style.marginBottom = panelHeight * fakeScrollRatio + "px";
        }

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: panel,
            start: "bottom bottom",
            end: () => fakeScrollRatio ? `+=${innerpanel.offsetHeight}` : "bottom top",
            pinSpacing: false,
            pin: true,
            scrub: true
          }
        });

        if (fakeScrollRatio) {
          tl.to(innerpanel, {
            yPercent: -100, 
            y: windowHeight, 
            duration: 1 / (1 - fakeScrollRatio) - 1, 
            ease: "none"
          });
        }
        
        tl.fromTo(panel, { scale: 1, opacity: 1 }, { scale: 0.7, opacity: 0.5, duration: 0.9 })
          .to(panel, { opacity: 0, duration: 0.1 });
      });

      // --- Special Text Reveal Logic for Section 4 (Miracle) ---
      const miracleSection = document.querySelector(".miracle-section");
      if (miracleSection) {
        gsap.fromTo(".word-reveal", 
          { opacity: 0.1, filter: "blur(10px)", y: 50 },
          {
            opacity: 1,
            filter: "blur(0px)",
            y: 0,
            stagger: 0.05,
            duration: 1,
            ease: "power2.out",
            scrollTrigger: {
              trigger: miracleSection,
              start: "top 60%", // Start revealing when section is 40% into view
              end: "center center",
              scrub: 1
            }
          }
        );

        gsap.fromTo(".heart-reveal",
          { opacity: 0, y: 50, scale: 0.5 },
          {
            opacity: 1,
            y: 0,
            scale: 1,
            duration: 1,
            ease: "back.out(1.7)",
            scrollTrigger: {
              trigger: miracleSection,
              start: "center 60%",
              end: "bottom bottom",
              toggleActions: "play none none reverse"
            }
          }
        );
      }

      // --- Memories Section Logic (Section 5) ---
      const memoriesSection = document.querySelector(".memories-section");
      if (memoriesSection) {
        // Title Reveal
        gsap.fromTo(".memories-title",
          { opacity: 0, y: 30, filter: "blur(10px)" },
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 1.5,
            ease: "power2.out",
            scrollTrigger: {
              trigger: memoriesSection,
              start: "top 70%",
              end: "top 30%",
              scrub: 1
            }
          }
        );

        // Slider Reveal
        gsap.fromTo(".memories-slider",
          { opacity: 0, y: 100, filter: "blur(20px)" },
          {
            opacity: 1,
            y: 0,
            filter: "blur(0px)",
            duration: 1.5,
            ease: "power2.out",
            scrollTrigger: {
              trigger: memoriesSection,
              start: "top 50%",
              end: "top 20%",
              scrub: 1
            }
          }
        );

        // Music Switch Trigger
        ScrollTrigger.create({
          trigger: memoriesSection,
          start: "top 60%", // Switch when section is coming into view
          onEnter: () => {
             if (audioRef.current && !audioRef.current.src.includes("Sweet")) {
                 // Fade out logic could be added here, but doing hard switch as requested
                 audioRef.current.src = "/assets/songs/Sweet - Cigarettes After Sex.mp3";
                 audioRef.current.currentTime = 41; // Start at 0:41
                 audioRef.current.play().then(() => setIsPlaying(true)).catch(e => console.log(e));
             }
          }
        });
      }

      // --- Scratch Section Logic (Section 7) ---
      const scratchSection = document.querySelector(".scratch-section");
      if (scratchSection) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: scratchSection,
            start: "top top",
            end: "+=150%", 
            pin: true,
            scrub: 1,
          }
        });

        // 1. Change Background Color (Black -> Theme Red)
        tl.to(scratchSection, {
          backgroundColor: "var(--background)",
          duration: 1,
          ease: "none"
        })
        // 2. Reveal Content (After BG change)
        .to(".scratch-content", {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 1,
          ease: "power2.out"
        }, "+=0.2"); 
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={containerRef} className="slides-wrapper w-full bg-[var(--background)]">
      {/* SECTION 1: COUNTER */}
      <section className="gsap-section w-full min-h-screen flex justify-center items-center relative overflow-hidden bg-[var(--background)] z-10">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col justify-center items-center px-6">
            
            <div className="relative z-10 flex flex-col items-center gap-4 text-center">
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="text-sm md:text-xl font-articulat tracking-[0.2em] uppercase text-[var(--foreground)] opacity-80"
              >
                We have been together for
              </motion.p>
              
              <div className="flex flex-col items-center">
                <motion.div className="flex flex-col items-center gap-0 md:gap-2">
                  <motion.span className="text-8xl md:text-[10rem] leading-none font-seasons">
                    {displayDays}
                  </motion.span>
                  <motion.span 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1, duration: 0.8 }}
                    className="text-3xl md:text-5xl font-seasons italic opacity-90"
                  >
                    Days
                  </motion.span>
                </motion.div>
              </div>
            </div>

            <motion.div 
              initial={{ opacity: 0, filter: "blur(10px)" }}
              animate={showDetails ? { opacity: 1, filter: "blur(0px)" } : {}}
              transition={{ duration: 1, ease: "easeOut" }}
              className="flex flex-col items-center gap-6 text-center w-full mt-6"
            >
              <div className="h-px w-32 md:w-48 bg-[var(--foreground)] opacity-20 my-2 mx-auto" />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-3xl md:text-4xl font-seasons tabular-nums">
                    {totalHours.toLocaleString()}
                  </span>
                  <span className="text-xs md:text-sm font-articulat tracking-widest uppercase opacity-70">
                    Hours Roughly
                  </span>
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span className="text-3xl md:text-4xl font-seasons tabular-nums flex items-center gap-2">
                    {totalHeartbeats.toLocaleString()}
                    <motion.span 
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ repeat: Infinity, duration: 0.8 }} 
                      className="text-red-500 text-2xl inline-block"
                    >
                      ♥
                    </motion.span>
                  </span>
                  <span className="text-xs md:text-sm font-articulat tracking-widest uppercase opacity-70">
                    Heartbeats Counted
                  </span>
                </div>
              </div>
              
              <p className="mt-8 text-sm font-articulat opacity-60 italic max-w-md">
                Since December 12th, 2025
              </p>
            </motion.div>

          </div>
        </div>
      </section>

      {/* SECTION 2: MESSAGE */}
      <section className="gsap-section w-full min-h-screen flex justify-center items-center relative overflow-hidden bg-[var(--foreground)] z-20">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col justify-center items-center px-8 py-20">
             
             <div className="w-full max-w-6xl text-center flex flex-col gap-8 text-[var(--background)]">
               <h2 className="text-4xl md:text-6xl lg:text-7xl font-seasons leading-tight">
                 Happy first Valentine’s Day.
               </h2>
               <div className="max-w-2xl mx-auto flex flex-col gap-8">
                 <p className="text-lg md:text-2xl font-articulat font-light leading-relaxed opacity-90">
                   It is strange how quickly I have gotten used to you being the background of everything I do.
                 </p>
                 <p className="text-lg md:text-2xl font-articulat font-light leading-relaxed opacity-90">
                   I have grown so fond of every little thing about you in such a short amount of time that it feels like you have always been there.
                 </p>
               </div>
               <div className="mt-8">
                 <span className="text-[var(--background)] text-6xl opacity-80">❦</span>
               </div>
             </div>

          </div>
        </div>
      </section>

      {/* SECTION 3: CONTINUATION */}
      <section className="gsap-section w-full min-h-screen flex justify-center items-center relative overflow-hidden bg-[var(--background)] z-30">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col justify-center items-center px-8 py-20">
             
             <div className="w-full max-w-4xl text-center flex flex-col gap-6 text-[var(--foreground)]">
               <h3 className="text-3xl md:text-5xl font-seasons leading-snug">
                 From those unplanned dates...
               </h3>
               
               <div className="flex flex-col gap-4 opacity-90">
                 <p className="text-lg md:text-2xl font-articulat font-light leading-relaxed">
                   ...to the way we started this year together on the phone, our cute moments have been the best part of my life lately.
                 </p>
                 <p className="text-lg md:text-2xl font-articulat font-light leading-relaxed">
                   Everything we have done so far just feels right.
                 </p>
                 <p className="text-lg md:text-2xl font-articulat font-light leading-relaxed">
                   Whether I am busy or just having a quiet moment, the thought of you is always there orbiting my mind and I wouldn&apos;t have it any other way.
                 </p>
               </div>
             </div>

          </div>
        </div>
      </section>

      {/* SECTION 4: THE MIRACLE */}
      <section className="gsap-section w-full min-h-screen flex justify-center items-center relative overflow-hidden bg-[var(--foreground)] z-40 miracle-section">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col justify-center items-center px-8 py-20">
             
             <div className="w-full max-w-5xl text-center text-[var(--background)] transform-gpu">
                {"I cannot quite explain how much you mean to me, but I hope you know how much I want you around. You are the person I think of first and the one I want to tell everything to. I love you more and most and definitely the mostest of them all.".split(" ").map((word, i) => (
                  <span key={i} className="word-reveal inline-block mx-2 text-2xl md:text-5xl font-seasons leading-relaxed">
                    {word}
                  </span>
                ))}
             </div>
             
             <div className="mt-16 overflow-hidden">
                <span className="heart-reveal inline-block text-[var(--background)] text-6xl md:text-8xl opacity-0 translate-y-20">
                  ♥
                </span>
             </div>

          </div>
        </div>
      </section>

      {/* SECTION 5: MEMORIES */}
      <section className="gsap-section w-full min-h-screen flex flex-col items-center relative overflow-hidden bg-black z-50 memories-section pt-32 pb-20">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col items-center px-4 md:px-8 gap-16">
             <h1 className="memories-title text-5xl md:text-8xl font-seasons text-white opacity-0 text-center">
               Our Memories
             </h1>
             
             {/* Infinite Video Marquee */}
             <div className="w-full relative overflow-hidden memories-slider opacity-0 translate-y-20 filter blur-sm">
                <div className="absolute inset-y-0 left-0 w-16 md:w-32 bg-gradient-to-r from-black to-transparent z-10 pointer-events-none" />
                <div className="absolute inset-y-0 right-0 w-16 md:w-32 bg-gradient-to-l from-black to-transparent z-10 pointer-events-none" />
                
                <motion.div 
                  className="flex gap-4 md:gap-8 w-max"
                  animate={{ x: "-50%" }}
                  transition={{ 
                    duration: 30, // Adjust speed (seconds for one full loop)
                    ease: "linear",
                    repeat: Infinity 
                  }}
                >
                  {[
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
                    // Duplicate for seamless loop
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
                  ].map((src, i) => (
                    <div 
                      key={i} 
                      className="relative w-[200px] h-[350px] md:w-[300px] md:h-[500px] flex-shrink-0 rounded-2xl overflow-hidden border border-white/10"
                    >
                      <video
                        src={src}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/10" /> {/* Subtle overlay if needed */}
                    </div>
                  ))}
                </motion.div>
             </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: FINAL TEXT */}
      <section className="w-full min-h-[50vh] flex flex-col justify-center items-center relative overflow-hidden bg-black z-50 pt-20 pb-20">
        <div className="section-content w-full h-full">
          <div className="section-inner w-full h-full flex flex-col justify-center items-center px-8">
             <p className="text-3xl md:text-5xl font-seasons italic text-white/80 text-center leading-relaxed">
               &quot;It&apos;s still less, we have to create more memories.&quot;
             </p>
          </div>
        </div>
      </section>

      {/* SECTION 7: SCRATCH SURPRISE */}
       <section className="scratch-section w-full min-h-screen flex flex-col items-center relative overflow-hidden bg-black z-50 pt-32 pb-20">
         
         <div className="section-content scratch-content opacity-0 w-full h-full relative z-20">
          <div className="section-inner w-full h-full flex flex-col items-center justify-center px-8 gap-12">
             <h2 className="text-4xl md:text-6xl font-seasons text-[var(--foreground)] text-center animate-pulse">
               Scratch for a surprise :)
             </h2>
             
             {/* Scratch Card Area */}
             <div className="flex flex-col items-center gap-8">
               <div className="relative w-[300px] h-[300px] md:w-[400px] md:h-[400px] bg-[var(--foreground)] rounded-2xl shadow-2xl flex items-center justify-center overflow-hidden shrink-0">
                  <p className="text-[var(--background)] font-seasons text-3xl md:text-4xl text-center px-4 leading-normal">
                     Will you be my valentine?
                  </p>
                  <canvas 
                    ref={canvasRef}
                    width={400}
                    height={400}
                    className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
                    onMouseDown={startDrawing}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onMouseMove={draw}
                    onTouchStart={startDrawing}
                    onTouchEnd={stopDrawing}
                    onTouchMove={draw}
                  />
               </div>


               <div className={`flex gap-8 mt-4 transition-all duration-700 ${isRevealed ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}>
                 <button 
                   onClick={handleYes}
                   disabled={!isRevealed}
                   className="px-12 py-4 bg-[var(--foreground)] text-[var(--background)] text-xl font-seasons rounded-full shadow-lg hover:scale-110 transition-transform duration-300"
                 >
                   Yes
                 </button>
                 <button 
                   onClick={handleNo}
                   style={noBtnPos ? { position: "fixed", top: noBtnPos.top, left: noBtnPos.left, zIndex: 9999 } : {}}
                   className="px-12 py-4 bg-transparent border-2 border-[var(--foreground)] text-[var(--foreground)] text-xl font-seasons rounded-full opacity-60 hover:opacity-100 hover:bg-[var(--foreground)] hover:text-[var(--background)] transition-all duration-300"
                 >
                   No
                 </button>
               </div>
             </div>
          </div>
         </div>
      </section>

      {/* SUCCESS OVERLAY */}
      {isSuccess && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
          className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center p-8"
        >
          <div className="w-full max-w-2xl flex flex-col items-center text-center gap-12">
             <motion.h1 
               initial={{ y: 20, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               transition={{ delay: 0.5, duration: 1 }}
               className="text-5xl md:text-7xl font-seasons text-[var(--foreground)] leading-tight"
             >
               Thanks, I love you so much.
             </motion.h1>

             <motion.div 
               initial={{ y: 20, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               transition={{ delay: 1, duration: 1 }}
               className="w-full flex flex-col gap-6"
             >
               <div className="relative w-full group">
                 <input 
                   type="text" 
                   value={comment}
                   onChange={(e) => setComment(e.target.value)}
                   placeholder="Leave a sweet note..."
                   disabled={isSending || sendingStatus === 'success'}
                   className="w-full bg-transparent border-b border-[var(--foreground)]/30 text-[var(--foreground)] text-xl md:text-2xl font-articulat py-4 focus:outline-none focus:border-[var(--foreground)] transition-colors placeholder:text-[var(--foreground)]/30 text-center"
                 />
                 <div className="absolute bottom-0 left-0 w-full h-px bg-[var(--foreground)] scale-x-0 group-focus-within:scale-x-100 transition-transform duration-500 origin-center" />
               </div>

               <button 
                 onClick={handleCommentSubmit}
                 disabled={isSending || sendingStatus === 'success' || !comment.trim()}
                 className="mt-4 px-8 py-3 bg-[var(--foreground)]/10 hover:bg-[var(--foreground)]/20 text-[var(--foreground)] font-articulat tracking-widest uppercase text-sm rounded-full transition-all disabled:opacity-50 disabled:cursor-not-allowed mx-auto"
               >
                 {isSending ? "Sending..." : sendingStatus === 'success' ? "Sent with Love ♥" : "Send Note"}
               </button>

               {sendingStatus === 'error' && (
                 <p className="text-red-400 text-sm font-articulat">
                   Oops, something went wrong. Try again?
                 </p>
               )}
             </motion.div>
          </div>
        </motion.div>
      )}
      {/* VINYL RECORD PLAYER */}
      <div 
        className="fixed bottom-6 right-6 z-[60] flex items-center justify-center cursor-pointer group"
        onClick={togglePlay}
        title={isPlaying ? "Pause Music" : "Play Music"}
      >
        <motion.div
           animate={{ rotate: isPlaying ? 360 : 0 }}
           transition={{ duration: 5, repeat: Infinity, ease: "linear", repeatType: "loop" }}
           className="relative w-24 h-24 md:w-32 md:h-32"
           style={{ filter: "drop-shadow(0px 10px 20px rgba(0,0,0,0.5))" }}
        >
           <Image
             src="/assets/music assets/Vintage Vibes  Collage Art 35.png"
             alt="Vinyl Record"
             width={200}
             height={200}
             className="w-full h-full object-contain"
           />
           {/* Center Hole / Label */}
           <div className="absolute inset-0 m-auto w-8 h-8 md:w-10 md:h-10 bg-[#1a1a1a] rounded-full flex items-center justify-center border-2 border-white/20">
               <div className="w-2 h-2 md:w-3 md:h-3 bg-black rounded-full" />
           </div>
        </motion.div>
        
        {/* Play/Pause Indicator (Optional) */}
        {!isPlaying && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-3xl text-white drop-shadow-md">▶</span>
            </div>
        )}
      </div>
    </div>
  );
}
