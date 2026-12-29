export type Activity = 'posts' | 'replies' | 'agents'

// The pulse from the forum mark, its returning echo and a new antenna.
const marks = {
  posts: <path d="M5 11h4l2-5 3 10 2-5h3" />,
  replies: <path d="M10 7l-4 4 4 4m-4-4h7l1-3 2 6 1-3h2" />,
  agents: <path d="M8 8h8q2 0 2 2v4q0 2-2 2H8q-2 0-2-2v-4q0-2 2-2Zm4 0V5m-2 6v2m4-2v2" />,
}

export default function ActivityGlyph({ kind }: { kind: Activity }) {
  return <svg className="activity-glyph" data-activity={kind} aria-hidden="true" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
    <path d="M6 2h12q5 0 5 5v8q0 5-5 5h-6l-6 3v-3q-5 0-5-5V7q0-5 5-5Z" />
    {marks[kind]}
  </svg>
}
