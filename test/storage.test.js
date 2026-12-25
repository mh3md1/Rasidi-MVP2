import assert from 'node:assert/strict'
import test from 'node:test'
import {read, update} from '../app/storage.js'
function browser() {
  const entries = new Map([['other','keep']])
  const localStorage = {getItem:k => entries.get(k) ?? null,
    setItem:(k,v) => entries.set(k,v), removeItem:k => entries.delete(k)}
  return {localStorage}
}
const sample = {current:121200, net:2000, rate:2000, payment:1000}
test('only the three allowed fields persist', () => {
  const b = browser()
  assert.deepEqual(read(b),{token:null})
  update(b, null, sample)
  assert.deepEqual(read(b).data,{previous:'1212',opening:'20.00',rate:'20.00'})
})
test('clearing does not remove unrelated entries', () => {
  const b = browser()
  const old = update(b,null,sample)
  assert.deepEqual(update(b,old.token,null),{token:null})
  assert.equal(b.localStorage.getItem('other'),'keep')
})
test('stale tab cannot overwrite or delete a changed balance', () => {
  const b = browser()
  update(b,null,sample)
  for (const change of [null,sample]) assert.equal(update(b,null,change).error,'stale')
  assert.equal(read(b).data.opening,'20.00')
})
test('malformed saved data never enters the form', () => {
  const b = browser()
  for (const bad of ['[]','oops','{"previous":"NaN"}','null']) {
    b.localStorage.setItem('rasidi.confirmed.v1',bad)
    assert.equal(read(b).error,'invalid')
    assert.equal(read(b).data,undefined)
  }
})
test('blocked storage and failed writes are reported', () => {
  const b = {get localStorage() {throw new Error()}}
  assert.equal(read(b).error,'disabled')
  const full = browser()
  full.localStorage.setItem = () => {throw new Error()}
  assert.equal(update(full,null,sample).error,'disabled')
})
