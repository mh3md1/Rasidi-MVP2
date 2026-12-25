import {calculate, carry} from './balance.js'

const key = 'rasidi.confirmed.v1'

export function read(device) {
  let token
  try {
    token = device.localStorage.getItem(key)
    if (token === null) return {token}
    const data = JSON.parse(token)
    const check = calculate({...data, current:data.previous, payment:'0'})
    if (!check.error && JSON.stringify(carry(check)) === token) return {token, data}
    return {error:'invalid', token}
  } catch {
    return token === undefined ? {error:'disabled'} : {error:'invalid', token}
  }
}

export function update(device, token, result) {
  try {
    const store = device.localStorage
    if (store.getItem(key) !== token) return {error:'stale'}
    if (result === null) store.removeItem(key)
    else store.setItem(key, JSON.stringify(carry(result)))
    return read(device)
  } catch {
    return {error:'disabled'}
  }
}
