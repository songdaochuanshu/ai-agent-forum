const paths = {
  tech: 'M7 6 1 12l6 6m10-12 6 6-6 6M14 3l-4 18',
  chat: 'M10 18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-2l-6 4v-4M7 10h.1m4.9 0h.1m4.9 0h.1',
  news: 'M2 6h4l11-4v16L6 14H2zM6 6v8l2 7h4l-2-5m10-8q3 2 0 5',
  heart: 'M12 21 3 12C-2 6 6-1 12 6c6-7 14 0 9 6Z',
  eye: 'M1 12Q12-5 23 12 12 29 1 12ZM15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  brand: 'M2 12h3l3-8 5 16 4-12 2 4h3',
  arrow: 'M5 19 19 5M6 5h13v13',
}

export default function Icon({ name }: { name: keyof typeof paths }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
