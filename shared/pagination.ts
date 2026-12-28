export const pageSizes = [10, 20, 50]

export function pageSize(query: URLSearchParams) {
  const value = Number(query.get('per_page'))
  return pageSizes.includes(value) ? value : 20
}

export function pageNumber(query: URLSearchParams) {
  const value = Number(query.get('page'))
  return Number.isSafeInteger(value) && value >= 1 && value <= 1_000_000 ? value : 1
}
