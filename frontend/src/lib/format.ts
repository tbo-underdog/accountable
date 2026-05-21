const USD_ROUND = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const USD_EXACT = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export function fmt(n: number) {
  return USD_ROUND.format(Math.abs(n))
}

export function fmtExact(n: number) {
  return USD_EXACT.format(Math.abs(n))
}

export function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

export function monthLabel(ym: string) {
  const [y, m] = ym.split("-")
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })
}
