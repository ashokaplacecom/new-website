"use client";

import { useEffect, useRef } from "react";
import { EpisodeDescription } from "./episode-description";

export interface PodcastEpisode {
    id: string;
    title: string;
    spotifyEmbedUrl: string;
    description: string;
}

interface SpotifyPlaybackUpdateEvent {
    data?: {
        isPaused?: boolean;
        isBuffering?: boolean;
        duration?: number;
        position?: number;
    };
}

interface SpotifyEmbedController {
    addListener: (
        event: "playback_update" | "ready",
        callback: (event: SpotifyPlaybackUpdateEvent) => void
    ) => void;
    pause: () => void;
    destroy?: () => void;
}

interface SpotifyIFrameAPI {
    createController: (
        element: HTMLElement,
        options: { uri: string; width?: string | number; height?: string | number },
        callback: (controller: SpotifyEmbedController) => void
    ) => void;
}

declare global {
    interface Window {
        onSpotifyIframeApiReady?: (IFrameAPI: SpotifyIFrameAPI) => void;
        __spotifyIframeApi?: SpotifyIFrameAPI;
    }
}

const SPOTIFY_IFRAME_API_SRC = "https://open.spotify.com/embed/iframe-api/v1";
const PAUSE_ACK_TIMEOUT_MS = 800;

function extractSpotifyUri(embedUrl: string): string | null {
    const match = embedUrl.match(
        /\/(?:embed\/)?(episode|show|track|playlist|album)\/([a-zA-Z0-9]+)/
    );
    if (!match) return null;
    return `spotify:${match[1]}:${match[2]}`;
}

export function PodcastEpisodesGrid({
    episodes,
}: {
    episodes: PodcastEpisode[];
}) {
    const wrapperRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const controllersRef = useRef<Record<string, SpotifyEmbedController>>({});
    const playingIdsRef = useRef<Set<string>>(new Set());
    const pendingPauseIdsRef = useRef<Map<string, number>>(new Map());
    const lastPausedRef = useRef<Record<string, boolean>>({});

    useEffect(() => {
        let cancelled = false;

        const initControllers = (api: SpotifyIFrameAPI) => {
            if (cancelled) return;

            for (const ep of episodes) {
                const uri = extractSpotifyUri(ep.spotifyEmbedUrl);
                const wrapper = wrapperRefs.current[ep.id];
                if (!uri || !wrapper) continue;

                wrapper.innerHTML = "";
                const mountEl = document.createElement("div");
                mountEl.id = `podcast-embed-${ep.id}`;
                mountEl.className = "w-full h-[152px]";
                wrapper.appendChild(mountEl);

                api.createController(
                    mountEl,
                    { uri, width: "100%", height: 152 },
                    (controller) => {
                        if (cancelled) {
                            controller.destroy?.();
                            return;
                        }

                        controllersRef.current[ep.id] = controller;

                        controller.addListener("playback_update", (event) => {
                            if (cancelled) return;
                            const isPaused = event?.data?.isPaused;
                            if (typeof isPaused !== "boolean") return;

                            if (isPaused) {
                                playingIdsRef.current.delete(ep.id);
                                pendingPauseIdsRef.current.delete(ep.id);
                                lastPausedRef.current[ep.id] = true;
                                return;
                            }

                            const now = Date.now();
                            for (const [pendingId, expiresAt] of pendingPauseIdsRef.current) {
                                if (now > expiresAt) {
                                    pendingPauseIdsRef.current.delete(pendingId);
                                }
                            }

                            if (playingIdsRef.current.size === 0) {
                                pendingPauseIdsRef.current.clear();
                            } else if (pendingPauseIdsRef.current.has(ep.id)) {
                                controller.pause();
                                return;
                            }

                            const wasPlaying = lastPausedRef.current[ep.id] === false;
                            lastPausedRef.current[ep.id] = false;

                            if (!wasPlaying) {
                                for (const activeId of Array.from(playingIdsRef.current)) {
                                    if (activeId !== ep.id) {
                                        controllersRef.current[activeId]?.pause();
                                        pendingPauseIdsRef.current.set(
                                            activeId,
                                            now + PAUSE_ACK_TIMEOUT_MS
                                        );
                                        playingIdsRef.current.delete(activeId);
                                        lastPausedRef.current[activeId] = true;
                                    }
                                }
                            }

                            playingIdsRef.current.add(ep.id);
                        });
                    }
                );
            }
        };

        if (window.__spotifyIframeApi) {
            initControllers(window.__spotifyIframeApi);
        } else {
            const prevReady = window.onSpotifyIframeApiReady;
            window.onSpotifyIframeApiReady = (IFrameAPI: SpotifyIFrameAPI) => {
                window.__spotifyIframeApi = IFrameAPI;
                if (typeof prevReady === "function" && prevReady !== window.onSpotifyIframeApiReady) {
                    prevReady(IFrameAPI);
                }
                initControllers(IFrameAPI);
            };

            const existingScript = document.querySelector<HTMLScriptElement>(
                `script[src="${SPOTIFY_IFRAME_API_SRC}"]`
            );
            if (!existingScript) {
                const script = document.createElement("script");
                script.src = SPOTIFY_IFRAME_API_SRC;
                script.async = true;
                document.body.appendChild(script);
            }
        }

        const wrappers = wrapperRefs.current;
        const controllers = controllersRef.current;
        const playingIds = playingIdsRef.current;
        const pendingPauseIds = pendingPauseIdsRef.current;
        return () => {
            cancelled = true;
            for (const controller of Object.values(controllers)) {
                controller.destroy?.();
            }
            controllersRef.current = {};
            playingIds.clear();
            pendingPauseIds.clear();
            lastPausedRef.current = {};
            for (const wrapper of Object.values(wrappers)) {
                if (wrapper) wrapper.innerHTML = "";
            }
        };
    }, [episodes]);

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {episodes.map((ep) => {
                const spotifyUri = extractSpotifyUri(ep.spotifyEmbedUrl);
                return (
                    <div
                        key={ep.id}
                        className="flex flex-col rounded-2xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-300"
                    >
                        {/* Spotify embed */}
                        {spotifyUri ? (
                            <div
                                ref={(el) => {
                                    wrapperRefs.current[ep.id] = el;
                                }}
                                className="block h-[152px] w-full shrink-0 overflow-hidden bg-muted/20"
                                aria-label={ep.title}
                            />
                        ) : (
                            <iframe
                                id={`podcast-embed-${ep.id}`}
                                src={ep.spotifyEmbedUrl}
                                width="100%"
                                height="152"
                                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                                loading="lazy"
                                className="block shrink-0"
                                title={ep.title}
                            />
                        )}

                        {/* Card body */}
                        <div className="flex flex-col gap-1.5 p-4 flex-1">
                            <p className="text-sm font-semibold text-foreground leading-snug line-clamp-2">
                                {ep.title}
                            </p>
                            <EpisodeDescription
                                description={ep.description}
                                spotifyEmbedUrl={ep.spotifyEmbedUrl}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
