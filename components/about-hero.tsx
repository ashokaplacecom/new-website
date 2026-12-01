"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { TextAnimate } from "@/components/ui/text-animate";
import { TypingAnimation } from "@/components/ui/typing-animation";
import { InteractiveHoverButton } from "@/components/ui/interactive-hover-button";
import type { AboutHeroSection } from "@/lib/content-types";
import { cn } from "@/lib/utils";

interface AboutHeroProps {
    section: AboutHeroSection;
}

/**
 * Viewport-fitted PlaceCom hero combining the crimson geometric lattice
 * with razor-sharp vector frame/corner motifs, official white emblem, and
 * dynamic animated typography so the entire banner fits at 100% zoom cleanly.
 */
export function AboutHero({ section }: AboutHeroProps) {
    const containerRef = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({
        target: containerRef,
        offset: ["start start", "end start"],
    });

    const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);
    const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

    const headingText = section.heading || "The Placement Committee";
    const subheadingText =
        section.subheading ||
        "Internships, Placements & Careers at Ashoka University";

    return (
        <div className="w-full py-2 sm:py-3">
            <section
                ref={containerRef}
                className={cn(
                    "relative mx-auto flex w-full min-h-[340px] sm:min-h-0 sm:aspect-video max-w-[min(100%,calc((100dvh-6.75rem)*16/9))] items-center justify-center overflow-hidden rounded-lg bg-[#be2122] shadow-md",
                    section.className
                )}
                aria-label="About PlaceCom hero"
            >
                {/* ── Crimson Geometric Lattice Background ────────────────────── */}
                <motion.div
                    className="absolute inset-0 z-0"
                    initial={{ opacity: 0.9, scale: 1.02 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                    style={{ y: bgY }}
                >
                    {section.backgroundImage ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={section.backgroundImage}
                            alt="PlaceCom geometric pattern"
                            className="h-full w-full object-cover object-center"
                        />
                    ) : (
                        <div className="h-full w-full bg-gradient-to-br from-[#be2122] via-[#a31b1c] to-[#163c60]" />
                    )}
                </motion.div>

                {/* ── Crisp White Inset Frame (Responsive on All Aspect Ratios) ── */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-3 sm:inset-5 z-10 border-2 sm:border-[3px] border-white/95"
                />

                {/* ── Exact Navy Corner Circles matching Banner Accent Overlay ── */}
                <svg
                    viewBox="0 0 1376 768"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                >
                    <circle cx="1320" cy="88" r="273" fill="#163C60" />
                    <circle cx="87" cy="712" r="172" fill="#163C60" />
                </svg>

                {/* ── Top-Left Official PlaceCom Emblem (Crisp White) ─────────── */}
                <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
                    className="pointer-events-none absolute top-[7.5%] left-[6.5%] sm:top-[6.5%] sm:left-[4.2%] z-20"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src="/placecom_logo.png"
                        alt="Placement Committee Logo"
                        className="h-8 sm:h-11 md:h-14 w-auto object-contain brightness-0 invert drop-shadow-sm"
                    />
                </motion.div>

                {/* ── Dynamic Centered Editorial Content ──────────────────────── */}
                <motion.div
                    className="relative z-30 mx-auto flex max-w-3xl flex-col items-center justify-center px-8 sm:px-14 text-center"
                    style={{ opacity: contentOpacity }}
                >
                    <TextAnimate
                        animation="blurInUp"
                        by="word"
                        duration={0.65}
                        as="h1"
                        className="font-serif text-2xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-bold uppercase tracking-[0.04em] text-[#FAF7F0] leading-[1.12] drop-shadow-[0_2px_8px_rgba(0,0,0,0.22)]"
                    >
                        {headingText}
                    </TextAnimate>

                    {subheadingText && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.45, duration: 0.45, ease: "easeOut" }}
                            className="mt-3 sm:mt-4 inline-block bg-[#163C60] px-3.5 sm:px-6 py-1.5 sm:py-2 shadow-md"
                        >
                            <TypingAnimation
                                className="font-serif text-[11px] sm:text-sm md:text-base font-medium text-[#FAF7F0] tracking-wide"
                                duration={22}
                                delay={550}
                                showCursor={false}
                            >
                                {subheadingText}
                            </TypingAnimation>
                        </motion.div>
                    )}

                    {(section.cta?.href || section.secondaryCta?.href) && (
                        <motion.div
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 1.05, duration: 0.45, ease: "easeOut" }}
                            className="mt-5 sm:mt-7 flex flex-row items-center justify-center gap-3"
                        >
                            {section.cta?.href && (
                                <Link href={section.cta.href}>
                                    <InteractiveHoverButton
                                        className="rounded-md bg-white text-foreground border-white hover:border-white font-semibold text-xs sm:text-sm px-5 py-2 sm:px-7 sm:py-2.5 shadow-lg shadow-black/20"
                                    >
                                        {section.cta.label || "Connect with Us"}
                                    </InteractiveHoverButton>
                                </Link>
                            )}
                            {section.secondaryCta?.href && (
                                <Link
                                    href={section.secondaryCta.href}
                                    className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white hover:text-white bg-black/25 border border-white/40 hover:border-white/75 rounded-md px-5 py-2 sm:px-7 sm:py-2.5 transition-all duration-200"
                                >
                                    {section.secondaryCta.label || "View More"}
                                </Link>
                            )}
                        </motion.div>
                    )}
                </motion.div>
            </section>
        </div>
    );
}
