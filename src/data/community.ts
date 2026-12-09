// src/data/community.ts

export interface Group {
  id: string;
  name: string;
  description: string;
  members: number;
}

export interface Post {
  id: string;
  groupId: string;
  title: string;
  author: string;
  authorId?: string;
  verifiedBadge?: string;
  createdAt: string;
  content: string;
  replies: number;
}

export interface CommunityEvent {
  id: string;
  title: string;
  host: string;
  category: "Workshop" | "Info Session" | "Networking";
  date: string;
  time: string;
  location: string;
  description: string;
  rsvpUrl: string;
}

export const GROUPS: Group[] = [
  {
    id: "clearance",
    name: "Clearance & SF-86 Prep",
    description:
      "Anonymous Q&A on background investigations, SF-86 timelines, polygraphs, and OPSEC.",
    members: 42,
  },
  {
    id: "careers",
    name: "Internships, Cyber & Analysis",
    description:
      "Application timelines, federal resumes, OSINT/cyber labs, and IC interview prep.",
    members: 68,
  },
];

export const POSTS: Post[] = [
  {
    id: "1",
    groupId: "clearance",
    title: "How far back do I need to list part-time jobs on the SF-86?",
    author: "blue_falcon99",
    createdAt: "3h ago",
    content:
      "Do short seasonal retail jobs from high school still need to be included if they were within the last 7 years?",
    replies: 5,
  },
  {
    id: "2",
    groupId: "clearance",
    title: "Foreign travel reporting tips for study abroad students",
    author: "metro_analyst",
    createdAt: "1d ago",
    content:
      "Keep a spreadsheet of your exact entry/exit dates and hotel addresses before you apply—digging through old emails later is rough.",
    replies: 8,
  },
  {
    id: "3",
    groupId: "careers",
    title: "How early should I apply for Summer 2027 IC internships?",
    author: "cyber_owl",
    createdAt: "2h ago",
    content:
      "CIA closes in January and FBI Honors is in the fall. Are most agencies looking 9–12 months out because of clearances?",
    replies: 4,
  },
  {
    id: "4",
    groupId: "careers",
    title: "Best free OSINT & Cyber Threat Intel labs for a resume?",
    author: "packet_tracer",
    createdAt: "2d ago",
    content:
      "Looking to build a stronger technical portfolio before applying to NSA/DIA entry-level roles. Any recommended CTFs?",
    replies: 7,
  },
];

export const EVENTS: CommunityEvent[] = [
  {
    id: "fbi-nyc",
    title: "FBI NYC Field Office: Honors Internship Info Session",
    host: "FBI Recruiting",
    category: "Info Session",
    date: "Dec 4, 2027",
    time: "6:00 PM – 7:30 PM EST",
    location: "Virtual (Zoom)",
    description:
      "Meet NYC-based Special Agents and Analysts to learn about the Honors Internship timeline and application tips.",
    rsvpUrl: "#",
  },
  {
    id: "sf86-workshop",
    title: "Navigating the SF-86 & Security Clearance Process",
    host: "HIPE INTEL COM",
    category: "Workshop",
    date: "Dec 11, 2027",
    time: "5:30 PM – 7:00 PM EST",
    location: "John Jay College / Hybrid",
    description:
      "Step-by-step breakdown of background investigations, common pitfalls for college students, and early prep.",
    rsvpUrl: "#",
  },
  {
    id: "cuny-mixer",
    title: "CUNY Intelligence & Cybersecurity Student Mixer",
    host: "CUNY IC-CAE",
    category: "Networking",
    date: "Dec 18, 2027",
    time: "4:00 PM – 6:00 PM EST",
    location: "Baruch College Vertical Campus",
    description:
      "Connect with CUNY students pursuing careers in national security, OSINT, and federal cyber defense.",
    rsvpUrl: "#",
  },
];

export const EVENT_CATEGORIES = [
  "All",
  "Info Session",
  "Workshop",
  "Networking",
] as const;

export function isUpcomingEvent(event: CommunityEvent): boolean {
  const parsed = Date.parse(event.date);
  if (Number.isNaN(parsed)) return true; // Keep events with TBD / non-date strings
  return parsed + 86_400_000 >= Date.now();
}


export interface Reply {
  id: string;
  author: string;
  authorId?: string;
  verifiedBadge?: string;
  createdAt: string;
  content: string;
}

export const INITIAL_REPLIES: Record<string, Reply[]> = {
  "1": [
    {
      id: "r1",
      author: "johnjay_grad",
      createdAt: "2h ago",
      content:
        "Yes—list everything within the timeframe asked (usually 10 years, or back to age 18). Even short summer retail jobs need to be on there so there are no unexplained gaps.",
    },
  ],
  "3": [
    {
      id: "r2",
      author: "baruch_sec",
      createdAt: "1h ago",
      content:
        "Yep, 9–12 months out is standard. Apply the fall before the summer you want to start.",
    },
  ],
};