import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate, carry, money, units} from '../app/balance.js'
const base = {previous:'1200', current:'1212', opening:'40', payment:'10', rate:'2.50'}
const cases = [
  ['sample', {}, 1200, 3000, 2000, 'credit'],
  ['higher rate', {rate:'3'}, 1200, 3600, 1400, 'credit'],
  ['opening debt', {opening:'-5'}, 1200, 3000, -2500, 'due'],
  ['exact settlement', {opening:'20'}, 1200, 3000, 0, 'settled'],
  ['no use', {current:'1200'}, 0, 0, 5000, 'credit'],
  ['Arabic decimals', {current:'١٢١٢٫٥', rate:'٢٫٥٠'}, 1250, 3125, 1875, 'credit'],
  ['Persian digits and comma', {previous:'۱۲۰۰,۵'}, 1150, 2875, 2125, 'credit'],
  ['round half up', {current:'1200.01'}, 1, 3, 4997, 'credit'],
  ['fractional charge below half', {current:'1200.01',rate:'0.49'}, 1, 0, 5000, 'credit']
]
for (const [name, fields, usage, charge, net, status] of cases) {
  test(name, () => {
    const r = calculate({...base,...fields})
    assert.deepEqual([r.usage,r.charge,r.net,r.status], [usage,charge,net,status])
  })
}
for (const [name,key,value,reason] of [
  ['decrease','current','1199','decrease'], ['zero price','rate','0','zero'],
  ['negative price','rate','-1','format'], ['blank reading','current',' ','format'],
  ['negative payment','payment','-2','format'], ['precision','rate','2.555','format'],
  ['malformed value','opening','<b>','format'], ['exponent','payment','1e4','format'],
  ['out of range','current','100000000','format']
]) {
  test(name, () => {
    const r = calculate({...base,[key]:value})
    assert.deepEqual([r.error,r.reason],[key,reason])
  })
}
test('next period excludes old payment', () => {
  const next = carry(calculate(base))
  assert.deepEqual(next, {previous:'1212',opening:'20.00',rate:'2.50'})
  const end = calculate({...next, payment:'0',current:'1218'})
  assert.equal(money(end.net),'5.00')
})
test('debt rolls over and can be paid', () => {
  const next = carry(calculate({...base,opening:'0',current:'1212.10'}))
  assert.equal(units(121210),'1212.1')
  assert.equal(next.opening,'-20.25')
  assert.equal(calculate({...next,current:'1212.1',payment:'20.25'}).status,'settled')
})
