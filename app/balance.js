// Readings are hundredths of a kWh, money is hundredths of a shekel.
// Limit the digits before multiplying, so even the largest product is exact.
const limits = {previous: 8, current: 8, rate: 3, opening: 11, payment: 9}

function parse(raw, key) {
  const str = String(raw ?? '').trim()
    .replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) & 15))
    .replace(/[٫,]/g, '.').replace('−', '-')
  const match = /^(-?)([0-9]+)(?:\.([0-9]{1,2}))?$/.exec(str)
  if (!match || match[2].length > limits[key] || (match[1] && key !== 'opening')) return null
  const magnitude = Number(match[2]) * 100 + Number((match[3] || '').padEnd(2, '0'))
  return match[1] && magnitude ? -magnitude : magnitude
}

export function money(n) {
  return (n < 0 ? '-' : '') + Math.floor(Math.abs(n) / 100) + '.' +
    String(Math.abs(n) % 100).padStart(2, '0')
}
export const units = n => money(n).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')

export function calculate(raw) {
  const values = {}
  for (const key of Object.keys(limits)) {
    const value = parse(raw[key], key)
    if (value === null) return {error: key, reason: 'format', max: limits[key]}
    values[key] = value
  }
  const {previous, current, rate, opening, payment} = values
  if (rate === 0) return {error: 'rate', reason: 'zero'}
  if (current < previous) return {error: 'current', reason: 'decrease'}
  const usage = current - previous
  const charge = Math.floor((usage * rate + 50) / 100)
  const net = opening + payment - charge
  if (Math.abs(net) >= 10 ** (limits.opening + 2)) return {error: 'opening', reason: 'limit'}
  const status = net < 0 ? 'due' : net > 0 ? 'credit' : 'settled'
  return {...values, usage, charge, net, status}
}

export function carry(result) {
  return {previous: units(result.current), opening: money(result.net), rate: money(result.rate)}
}
