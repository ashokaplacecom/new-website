import { getPageContent, getJsonData } from "@/lib/content";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import type { Metadata } from "next";
import { PodcastEpisodesGrid, type PodcastEpisode } from "./podcast-episodes-grid";

export const metadata: Metadata = {
    title: "Podcast — Connect PlaceCom",
    description:
        "Candid conversations about careers, ambition, and life after Ashoka University — the PlaceCom Podcast.",
};

/* ─── Types ─── */
interface PodcastData {
    episodes: PodcastEpisode[];
}

export const revalidate = 0;

/* ─── Page (Server Component) ─── */
export default function PodcastPage() {
    const { frontmatter, content } = getPageContent("podcast");
    const { episodes } = getJsonData<PodcastData>("podcast");

    return (
        <main className="min-h-screen w-full">
            <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">

                {/* ── Page Header ── */}
                <div className="mb-10 md:mb-14">
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-foreground leading-tight mb-4">
                        {frontmatter.title ?? "PlaceCom Podcast"}
                    </h1>
                    <MarkdownRenderer content={content} />
                </div>

                {/* ── Episodes Grid ── */}
                <PodcastEpisodesGrid episodes={episodes} />

            </div>
        </main>
    );
}
