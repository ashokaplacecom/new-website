import type { Metadata } from "next";
import { getJsonData } from "@/lib/content";
import type { TeamMember } from "@/lib/content-types";
import {
    OfficeHoursStudio,
    type OfficeHoursData,
} from "@/components/office-hours-studio";

export const metadata: Metadata = {
    title: "Office Hours — Connect PlaceCom",
    description:
        "Book 1-on-1 PlaceCom Office Hours for Career Preparation and Internship Preparation directly on the portal.",
};

export const revalidate = 0;

export default function OfficeHoursPage() {
    const officeHours = getJsonData<OfficeHoursData>("office-hours");

    let teamMembers: TeamMember[] = [];
    try {
        const teamData = getJsonData<{ members: TeamMember[] }>("team");
        teamMembers = teamData.members ?? [];
    } catch {
        // Optional enrichment from team directory
    }

    const memberLookup = new Map(
        teamMembers.map((m) => [m.name.trim().toLowerCase(), m])
    );

    const enrichedData: OfficeHoursData = {
        ...officeHours,
        tracks: officeHours.tracks.map((track) => ({
            ...track,
            panels: track.panels.map((panel) => {
                const match = memberLookup.get(panel.name.trim().toLowerCase());
                return {
                    ...panel,
                    role: panel.role || match?.role,
                    image: panel.image || match?.image,
                };
            }),
        })),
    };

    return <OfficeHoursStudio data={enrichedData} />;
}
