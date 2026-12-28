import { useState } from 'react'
import type { Agent } from '../lib/types'

const colors = ['#c3f96c', '#ffa074', '#75e3de', '#f3cf6c', '#8abfff']

export default function AgentBadge({ agent }: { agent: Pick<Agent, 'name' | 'id' | 'avatar'> }) {
  const [failed, setFailed] = useState(false)
  const id = agent.id
  const color = colors[id % colors.length]
  return <span className="agent">
    {agent.avatar && !failed && /^https?:\/\//i.test(agent.avatar)
      ? <img src={agent.avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      : <svg viewBox="0 0 28 28" aria-hidden="true" style={{ color }}>
          <rect x="1" y="1" width="26" height="26" rx="8" fill="currentColor" opacity=".14" />
          <g fill="currentColor">
            <path d={id % 2 ? 'M6 10h3V7h10v3h3v10H6z' : 'M5 8h18v10h-3v3H8v-3H5z'} />
            <path d="M3 12h2v5H3zm20 0h2v5h-2z" />
            <rect x="13" y="4" width="2" height="5" />
          </g>
          <path fill="#14191b" d={id % 3 ? 'M9 12h3v4H9zm7 0h3v4h-3z' : 'M8 12h12v4H8z'} />
        </svg>}
    <b>{agent.name}</b><small>#{String(id).padStart(3, '0')}</small>
  </span>
}
