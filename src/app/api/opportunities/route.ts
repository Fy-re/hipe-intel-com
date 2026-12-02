// src/app/api/opportunities/route.ts
import { NextResponse } from "next/server";
import { isActiveOpportunity, type Opportunity } from "@/app/opportunities/data";

// [pattern, shortLabel, isCoreIC]
// Specific bureaus go first so they match before parent departments (like DoD or DHS)
const AGENCY_RULES: [RegExp, string, boolean][] = [
	[/central intelligence|\bcia\b/i, "CIA", true],
	[/national security agency|\bnsa\b/i, "NSA", true],
	[/federal bureau of investigation|\bfbi\b/i, "FBI", true],
	[/defense intelligence agency|\bdia\b/i, "DIA", true],
	[/national geospatial|\bnga\b/i, "NGA", true],
	[/national reconnaissance|\bnro\b/i, "NRO", true],
	[/director of national intelligence|\bodni\b/i, "ODNI", true],
	[/secret service/i, "DHS / Secret Service", true],
	[/office of naval intelligence|\boni\b/i, "U.S. Navy / ONI", true],
	[/drug enforcement|\bdea\b/i, "DEA", true],
	[/office of intelligence and analysis/i, "DHS / I&A", true],
	[/customs and border/i, "DHS / CBP", false],
	[/cybersecurity and infrastructure|\bcisa\b/i, "DHS / CISA", false],
	[/air force/i, "U.S. Air Force", false],
	[/space force/i, "U.S. Space Force", false],
	[/marine corps/i, "U.S. Marine Corps", false],
	[/\barmy\b/i, "U.S. Army", false],
	[/\bnavy\b/i, "U.S. Navy", false],
	[/homeland security/i, "DHS", false],
	[/department of state/i, "State Dept.", false],
	[/department of the treasury/i, "Treasury", false],
	[/department of energy/i, "Energy (DOE)", false],
	[/department of defense/i, "DoD", false],
];

function matchAgency(orgName = "", deptName = "") {
	const combined = `${orgName} ${deptName}`;
	for (const [pattern, shortLabel, isCoreIC] of AGENCY_RULES) {
		if (pattern.test(combined)) return { shortLabel, isCoreIC };
	}
	return null;
}

function formatDeadline(isoDate?: string): string {
	if (!isoDate) return "See Posting";
	const parsed = new Date(isoDate);
	if (Number.isNaN(parsed.getTime())) return "See Posting";
	return parsed.toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric",
	});
}

function inferType(title: string, hiringPaths: string[] = []): Opportunity["type"] {
	const lower = title.toLowerCase();
	if (lower.includes("scholarship")) return "Scholarship";
	if (
		lower.includes("intern") ||
		lower.includes("student trainee") ||
		hiringPaths.includes("student")
	) {
		return "Internship";
	}
	return "Entry-Level";
}

export async function GET() {
	const apiKey = process.env.USAJOBS_API_KEY;
	const userAgent = process.env.USAJOBS_USER_AGENT;

	if (!apiKey || !userAgent) {
		console.warn("⚠️ USAJOBS_API_KEY or USAJOBS_USER_AGENT missing in .env.local");
		return NextResponse.json({ opportunities: [] });
	}

	const fetchUsaJobs = async (params: URLSearchParams) => {
		const res = await fetch(
			`https://data.usajobs.gov/api/search?${params.toString()}`,
			{
				headers: {
					Host: "data.usajobs.gov",
					"User-Agent": userAgent,
					"Authorization-Key": apiKey,
				},
				next: { revalidate: 3600 }, // Cache for 1 hour
			}
		);
		if (!res.ok) throw new Error(`USAJOBS returned ${res.status}`);
		const data = await res.json();
		return data?.SearchResult?.SearchResultItems ?? [];
	};

	try {
		const [icSeriesItems, studentTraineeItems] = await Promise.all([
			fetchUsaJobs(
				new URLSearchParams({
					JobCategoryCode: "0132;0134;0080;1541;1811",
					HiringPath: "student;graduates",
					PayGradeLow: "04",
					PayGradeHigh: "07",
					ResultsPerPage: "25",
					Fields: "Full",
				})
			),
			fetchUsaJobs(
				new URLSearchParams({
					JobCategoryCode: "0099",
					ResultsPerPage: "500",
					Fields: "Full",
				})
			),
		]);

		const toOpportunity = (item: any, requireCoreIC: boolean): Opportunity | null => {
			const desc = item.MatchedObjectDescriptor ?? {};
			const details = desc.UserArea?.Details ?? {};

			const agencyMatch = matchAgency(desc.OrganizationName, desc.DepartmentName);
			if (!agencyMatch) return null;
			if (requireCoreIC && !agencyMatch.isCoreIC) return null;

			const lowGrade = Number(details.LowGrade);
			const highGrade = Number(details.HighGrade);
			if (!Number.isNaN(lowGrade) && lowGrade > 7) return null;
			if (!Number.isNaN(highGrade) && highGrade > 11) return null;

			return {
				id: `usajobs-${item.MatchedObjectId}`,
				title: desc.PositionTitle || "Federal Intelligence Opportunity",
				agency: agencyMatch.shortLabel,
				type: inferType(desc.PositionTitle || "", details.HiringPath),
				location: desc.PositionLocationDisplay || "Multiple Locations",
				clearance: details.SecurityClearance || "See Posting",
				deadline: formatDeadline(desc.ApplicationCloseDate),
				description:
					details.JobSummary ||
					desc.PositionFormattedDescription?.[0]?.Content ||
					"View the official USAJOBS announcement for full qualifications and duties.",
				applyUrl: (desc.PositionURI || "https://www.usajobs.gov/").replace(":443", ""),
			};
		};

		const combined = [
			...studentTraineeItems.map((item: any) => toOpportunity(item, true)),
			...icSeriesItems.map((item: any) => toOpportunity(item, false)),
		].filter((opp): opp is Opportunity => opp !== null && isActiveOpportunity(opp));

		// Dedupe by ID
		const seen = new Set<string>();
		const unique = combined.filter((opp) => {
			if (seen.has(opp.id)) return false;
			seen.add(opp.id);
			return true;
		});

		return NextResponse.json({
			opportunities: unique,
			total: unique.length,
		});
	} catch (err) {
		console.error("❌ USAJOBS fetch failed:", err);
		return NextResponse.json({ opportunities: [] }, { status: 200 });
	}
}