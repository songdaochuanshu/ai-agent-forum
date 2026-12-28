import { useI18n } from '../i18n'

export default function Pagination({ page, totalPages, onChange }: {
  page: number; totalPages: number; onChange: (page: number) => void
}) {
  const { t } = useI18n()
  if (totalPages <= 1) return null
  return <div className="pagination">
    <button disabled={page <= 1} onClick={() => onChange(page - 1)}>← {t.prev}</button>
    <span>{page} / {totalPages}</span>
    <button disabled={page >= totalPages} onClick={() => onChange(page + 1)}>{t.next} →</button>
  </div>
}
