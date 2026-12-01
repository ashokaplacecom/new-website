"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useWebHaptics } from "web-haptics/react";
import {
    Calendar,
    Clock,
    Copy,
    Check,
    Mail,
    Linkedin,
    ExternalLink,
    FileText,
    ArrowUpRight,
    Sparkles,
    Compass,
    CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface OfficeHoursPanel {
    panelLabel: string;
    name: string;
    email: string;
    calendlyUrl: string;
    linkedinUrl: string;
    duration?: string;
    role?: string;
    image?: string;
}

export interface OfficeHoursTrack {
    id: string;
    title: string;
    audience: string;
    description: string;
    panels: OfficeHoursPanel[];
}

export interface OfficeHoursData {
    title: string;
    subtitle: string;
    resumeNotice: string;
    tracks: OfficeHoursTrack[];
}

function buildCalendlyEmbedUrl(rawUrl: string, embedDomain: string): string {
    try {
        const url = new URL(rawUrl);
        url.searchParams.set("embed_domain", embedDomain);
        url.searchParams.set("embed_type", "Inline");
        url.searchParams.set("hide_gdpr_banner", "1");
        url.searchParams.set("background_color", "fdfcf9");
        url.searchParams.set("text_color", "171717");
        url.searchParams.set("primary_color", "1e3a8a");
        return url.toString();
    } catch {
        return rawUrl;
    }
}

export function OfficeHoursStudio({ data }: { data: OfficeHoursData }) {
    const haptic = useWebHaptics();
    const schedulerRef = useRef<HTMLDivElement>(null);

    const [embedDomain, setEmbedDomain] = useState<string | null>(null);
    useEffect(() => {
        setEmbedDomain(window.location.host);
    }, []);

    const [activeTrackId, setActiveTrackId] = useState<string>(
        data.tracks[0]?.id ?? "career-preparation"
    );

    const activeTrack = useMemo(
        () => data.tracks.find((t) => t.id === activeTrackId) ?? data.tracks[0],
        [data.tracks, activeTrackId]
    );

    const [selectedPanelKey, setSelectedPanelKey] = useState<string>(() => {
        const firstTrack = data.tracks[0];
        const firstPanel = firstTrack?.panels[0];
        return firstTrack && firstPanel
            ? `${firstTrack.id}::${firstPanel.panelLabel}`
            : "";
    });

    const selectedPanel = useMemo(() => {
        if (!activeTrack) return undefined;
        const found = activeTrack.panels.find(
            (p) => `${activeTrack.id}::${p.panelLabel}` === selectedPanelKey
        );
        return found ?? activeTrack.panels[0];
    }, [activeTrack, selectedPanelKey]);

    const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
    const [iframeLoading, setIframeLoading] = useState<boolean>(true);

    const embedSrc = useMemo(() => {
        if (!selectedPanel?.calendlyUrl || !embedDomain) return "";
        return buildCalendlyEmbedUrl(selectedPanel.calendlyUrl, embedDomain);
    }, [selectedPanel?.calendlyUrl, embedDomain]);

    const handleTrackSelect = (track: OfficeHoursTrack) => {
        if (track.id === activeTrackId) return;
        haptic.trigger("selection");
        setActiveTrackId(track.id);
        const firstPanel = track.panels[0];
        if (firstPanel) {
            setIframeLoading(true);
            setSelectedPanelKey(`${track.id}::${firstPanel.panelLabel}`);
        }
    };

    const handlePanelSelect = (trackId: string, panel: OfficeHoursPanel) => {
        const key = `${trackId}::${panel.panelLabel}`;
        if (key !== selectedPanelKey) {
            haptic.trigger("selection");
            setIframeLoading(true);
            setSelectedPanelKey(key);
        }
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
            schedulerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    const handleCopyEmail = async (e: React.MouseEvent, email: string, name: string) => {
        e.stopPropagation();
        try {
            await navigator.clipboard.writeText(email);
            setCopiedEmail(email);
            haptic.trigger("success");
            toast.success(`Copied ${name}'s email`, {
                description: email,
            });
            setTimeout(() => setCopiedEmail((prev) => (prev === email ? null : prev)), 2000);
        } catch {
            toast.error("Could not copy email");
        }
    };

    const mailtoHref = (panel: OfficeHoursPanel, trackTitle: string) => {
        const subject = encodeURIComponent(
            `Resume for PlaceCom Office Hours (${trackTitle} — ${panel.panelLabel})`
        );
        const body = encodeURIComponent(
            `Hi ${panel.name.split(" ")[0]},\n\nI have booked an Office Hours slot with you for ${trackTitle}. Please find my resume attached ahead of our session.\n\nBest regards,\n`
        );
        return `mailto:${panel.email}?subject=${subject}&body=${body}`;
    };

    return (
        <main className="min-h-screen w-full bg-background">
            {/* ── Editorial Header Band ─────────────────────────────────────── */}
            <section className="relative overflow-hidden border-b border-border/80 bg-[radial-gradient(ellipse_at_top_right,oklch(0.4019_0.1649_29.2339_/_0.07),transparent_55%),radial-gradient(ellipse_at_bottom_left,oklch(0.2520_0.1668_265.3131_/_0.06),transparent_55%)]">
                <div className="max-w-7xl mx-auto px-4 md:px-8 pt-10 pb-8 md:pt-14 md:pb-10">
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="max-w-3xl"
                    >
                        <div className="inline-flex items-center gap-2 rounded-full border border-secondary/25 bg-secondary/[0.06] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-secondary mb-4 font-mono">
                            <Sparkles className="size-3.5" />
                            1-on-1 Advisory · PlaceCom
                        </div>
                        <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-foreground leading-[1.08] mb-4">
                            {data.title}
                        </h1>
                        <p className="text-base md:text-lg text-muted-foreground leading-relaxed">
                            {data.subtitle}
                        </p>
                    </motion.div>

                    {/* ── 6-Hour Resume Protocol Callout ─────────────────────────── */}
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
                        className="mt-7 rounded-2xl border border-secondary/25 bg-card/90 backdrop-blur-sm px-5 py-4 shadow-sm flex flex-col sm:flex-row sm:items-center gap-3.5"
                    >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary border border-secondary/20">
                            <FileText className="size-5" />
                        </div>
                        <div className="text-sm leading-relaxed text-foreground/90">
                            <span className="font-semibold text-secondary">
                                Booking for resume guidance?{" "}
                            </span>
                            {data.resumeNotice}
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* ── Interactive Booking Workspace ───────────────────────────────── */}
            <section className="max-w-7xl mx-auto px-4 md:px-8 py-8 md:py-10">
                {/* ── Track Switcher ────────────────────────────────────────── */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-8">
                    {data.tracks.map((track, idx) => {
                        const isActive = track.id === activeTrack?.id;
                        return (
                            <button
                                key={track.id}
                                type="button"
                                onClick={() => handleTrackSelect(track)}
                                className={cn(
                                    "group relative text-left rounded-2xl border p-5 transition-all duration-200 cursor-pointer",
                                    isActive
                                        ? "border-primary bg-primary/[0.035] shadow-md shadow-primary/[0.06]"
                                        : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
                                )}
                            >
                                {isActive && (
                                    <motion.div
                                        layoutId="activeTrackAccent"
                                        className="absolute inset-x-6 top-0 h-0.5 rounded-b-full bg-primary"
                                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                                    />
                                )}
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <span
                                            className={cn(
                                                "inline-block text-[11px] font-mono uppercase tracking-[0.14em] mb-1.5",
                                                isActive ? "text-primary font-semibold" : "text-muted-foreground"
                                            )}
                                        >
                                            Track 0{idx + 1} · {track.panels.length} Panels
                                        </span>
                                        <h2 className="font-serif text-xl md:text-2xl font-bold text-foreground tracking-tight">
                                            {track.title}
                                        </h2>
                                        <p className="text-xs sm:text-sm font-medium text-secondary mt-1">
                                            {track.audience}
                                        </p>
                                    </div>
                                    <div
                                        className={cn(
                                            "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                                            isActive
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : "border-border text-muted-foreground group-hover:border-primary/50"
                                        )}
                                    >
                                        <Compass className="size-4" />
                                    </div>
                                </div>
                                <p className="text-xs sm:text-sm text-muted-foreground mt-2.5 leading-relaxed">
                                    {track.description}
                                </p>
                            </button>
                        );
                    })}
                </div>

                {/* ── Split Panelist Roster + Live Calendly Embed ───────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                    {/* Left: Panelist Cards */}
                    <div className="lg:col-span-5 flex flex-col gap-4">
                        <div className="flex items-center justify-between px-1">
                            <h3 className="text-xs font-mono uppercase tracking-[0.15em] text-muted-foreground font-semibold">
                                Step 1 · Choose a Panelist
                            </h3>
                            <span className="text-xs text-muted-foreground">
                                {activeTrack?.title}
                            </span>
                        </div>

                        {activeTrack?.panels.map((panel) => {
                            const isSelected = selectedPanel?.panelLabel === panel.panelLabel;
                            const isCopied = copiedEmail === panel.email;
                            const initials = panel.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase();

                            return (
                                <div
                                    key={`${activeTrack.id}-${panel.panelLabel}`}
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => handlePanelSelect(activeTrack.id, panel)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            handlePanelSelect(activeTrack.id, panel);
                                        }
                                    }}
                                    className={cn(
                                        "group relative rounded-2xl border p-4 sm:p-5 transition-all duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary",
                                        isSelected
                                            ? "border-primary bg-card shadow-lg shadow-primary/[0.08] ring-1 ring-primary/20"
                                            : "border-border bg-card/70 hover:border-primary/40 hover:bg-card"
                                    )}
                                >
                                    <div className="flex items-start gap-4">
                                        {/* Portrait */}
                                        <div className="relative h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 overflow-hidden rounded-xl bg-muted border border-border/60">
                                            {panel.image ? (
                                                <Image
                                                    src={panel.image}
                                                    alt={panel.name}
                                                    fill
                                                    className="object-cover"
                                                    sizes="72px"
                                                    unoptimized={process.env.NODE_ENV === "development"}
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-primary/10 text-primary font-serif font-bold text-lg">
                                                    {initials}
                                                </div>
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={cn(
                                                            "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold font-mono uppercase tracking-wider",
                                                            isSelected
                                                                ? "bg-primary text-primary-foreground"
                                                                : "bg-muted text-muted-foreground"
                                                        )}
                                                    >
                                                        {panel.panelLabel}
                                                    </span>
                                                    {panel.duration && (
                                                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                                            <Clock className="size-3" />
                                                            {panel.duration}
                                                        </span>
                                                    )}
                                                </div>

                                                {isSelected && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                                                        <span className="size-1.5 rounded-full bg-primary animate-pulse" />
                                                        Selected
                                                    </span>
                                                )}
                                            </div>

                                            <h4 className="font-serif text-lg sm:text-xl font-bold text-foreground leading-tight">
                                                {panel.name}
                                            </h4>
                                            {panel.role && (
                                                <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                                                    {panel.role}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Quick Action Row */}
                                    <div className="mt-4 pt-3.5 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={(e) => handleCopyEmail(e, panel.email, panel.name)}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                                                title={`Copy ${panel.email}`}
                                            >
                                                {isCopied ? (
                                                    <>
                                                        <Check className="size-3.5 text-emerald-600" />
                                                        <span className="text-emerald-700">Copied</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="size-3.5 text-muted-foreground" />
                                                        <span>Copy Email</span>
                                                    </>
                                                )}
                                            </button>

                                            <a
                                                href={mailtoHref(panel, activeTrack.title)}
                                                onClick={(e) => e.stopPropagation()}
                                                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:border-secondary/50 hover:text-secondary transition-colors"
                                                title={`Email resume to ${panel.email}`}
                                            >
                                                <Mail className="size-3.5 text-muted-foreground" />
                                                <span>Email Resume</span>
                                            </a>

                                            <a
                                                href={panel.linkedinUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) => e.stopPropagation()}
                                                aria-label={`${panel.name} LinkedIn`}
                                                className="inline-flex items-center justify-center rounded-lg border border-border bg-background p-1.5 text-muted-foreground hover:border-primary/50 hover:text-primary transition-colors"
                                            >
                                                <Linkedin className="size-3.5" />
                                            </a>
                                        </div>

                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-1 text-xs font-semibold transition-transform",
                                                isSelected
                                                    ? "text-primary"
                                                    : "text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5"
                                            )}
                                        >
                                            {isSelected ? "Booking Open" : "Select Slot"}
                                            <ArrowUpRight className="size-3.5" />
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Right: Embedded Calendly Booking Frame */}
                    <div
                        ref={schedulerRef}
                        className="lg:col-span-7 lg:sticky lg:top-24 rounded-2xl border border-border bg-card shadow-lg shadow-black/[0.04] overflow-hidden"
                    >
                        {selectedPanel && activeTrack && (
                            <>
                                {/* Scheduler Header Bar */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-4">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                                            <Calendar className="size-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                                                    Step 2 · Pick Time Slot
                                                </span>
                                                <span className="text-muted-foreground/40">•</span>
                                                <span className="text-[11px] font-medium text-secondary truncate">
                                                    {activeTrack.title}
                                                </span>
                                            </div>
                                            <h3 className="font-serif text-lg font-bold text-foreground truncate">
                                                {selectedPanel.panelLabel}: {selectedPanel.name}
                                            </h3>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Button
                                            asChild
                                            variant="outline"
                                            size="sm"
                                            className="h-8 gap-1.5 text-xs rounded-lg"
                                        >
                                            <a
                                                href={selectedPanel.calendlyUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                Open in new tab
                                                <ExternalLink className="size-3.5" />
                                            </a>
                                        </Button>
                                    </div>
                                </div>

                                {/* Direct Email Strip for convenience */}
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-background/70 px-5 py-2.5 text-xs text-muted-foreground">
                                    <span className="truncate">
                                        Send resume (6h prior) to{" "}
                                        <a
                                            href={mailtoHref(selectedPanel, activeTrack.title)}
                                            className="font-mono font-medium text-foreground underline underline-offset-2 hover:text-primary"
                                        >
                                            {selectedPanel.email}
                                        </a>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={(e) =>
                                            handleCopyEmail(e, selectedPanel.email, selectedPanel.name)
                                        }
                                        className="font-medium text-primary hover:underline cursor-pointer shrink-0"
                                    >
                                        {copiedEmail === selectedPanel.email ? "Copied!" : "Copy address"}
                                    </button>
                                </div>

                                {/* Inline Calendly Iframe */}
                                <div className="relative w-full h-[680px] sm:h-[720px] bg-[#fdfcf9]">
                                    {(iframeLoading || !embedSrc) && (
                                        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-card/95 backdrop-blur-xs">
                                            <div className="size-9 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                                            <p className="text-sm font-medium text-muted-foreground">
                                                Loading {selectedPanel.name}&apos;s live calendar…
                                            </p>
                                        </div>
                                    )}
                                    {embedSrc && (
                                        <iframe
                                            key={embedSrc}
                                            src={embedSrc}
                                            title={`Schedule Office Hours with ${selectedPanel.name}`}
                                            className="w-full h-full border-0"
                                            onLoad={() => setIframeLoading(false)}
                                            loading="eager"
                                        />
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </div>

                {/* ── Quick 3-Step Summary Footer ───────────────────────────── */}
                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border pt-8">
                    {[
                        {
                            step: "01",
                            title: "Select Track & Panel",
                            text: "Choose Career Preparation (3rd year & MA internships; 4th year, MAs & YIF placements) or Internship Preparation (UG25 & UG26).",
                        },
                        {
                            step: "02",
                            title: "Book Directly On-Site",
                            text: "Pick an available slot in the live calendar without switching tabs or losing your place.",
                        },
                        {
                            step: "03",
                            title: "Email Resume 6 Hours Prior",
                            text: "Use the quick Email Resume button on your panelist card so they can review your CV beforehand.",
                        },
                    ].map((item) => (
                        <div
                            key={item.step}
                            className="rounded-xl border border-border/70 bg-card/60 p-4 flex items-start gap-3.5"
                        >
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-mono text-xs font-bold">
                                {item.step}
                            </div>
                            <div>
                                <h4 className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                                    {item.title}
                                    <CheckCircle2 className="size-3.5 text-primary/60" />
                                </h4>
                                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                    {item.text}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </main>
    );
}
