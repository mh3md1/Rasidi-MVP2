import {calculate, money, units} from './balance.js'
import {read, update} from './storage.js'
const $ = id => document.getElementById(id)
const fields = ['previous','current','rate','opening','payment']
const sample = {previous:'1200',current:'1212',opening:'250',rate:'20.00',payment:'10'}
const price = n => money(n) + ' شيكل'
const kwh = n => units(n) + ' ك.و.س'
let snapshot, trial, result

function show(id) {
  for (const section of document.querySelectorAll('main > section')) section.hidden = section.id !== id
  $('mode').textContent = trial ? 'مثال تجريبي' : 'اشتراك المنزل'
  $(id).querySelector('h1').focus({preventScroll:true})
  window.scrollTo(0,0)
}

function rows(id, items) {
  $(id).replaceChildren()
  for (const [name,value] of items) {
    const row = document.createElement('div')
    for (const [tag,line] of [['dt',name],['dd',value]]) {
      const item = document.createElement(tag)
      item.textContent = line
      row.append(item)
    }
    $(id).append(row)
  }
}

function home(message = '') {
  trial = false
  result = null
  $('inputs').reset()
  for (const id of ['reviewData','finalData','usage','charge','amount','finalRead','saved']) $(id).replaceChildren()
  snapshot = read(window)
  const d = snapshot.data
  $('caption').textContent = d ? 'آخر قراءة محفوظة' : 'من عدّادك إلى رصيدك'
  $('headline').textContent = d ? d.previous + ' ك.و.س' : 'قراءتان وسعر الكيلو'
  $('summary').textContent = d ? (d.opening.startsWith('-') ? 'عليك ' : 'رصيدك ') +
    d.opening.replace('-','') + ' شيكل' : 'احسب التكلفة بالشيكل'
  $('tip').textContent = d ? 'أدخل القراءة الجديدة وأي دفعة منذ آخر حساب. راجع سعر الكيلو قبل التأكيد.' :
    'جهّز القراءة السابقة والحالية، ورصيدك وأي دفعة جديدة. تأكّد أن سعر الكيلو ثابت بين القراءتين.'
  $('start').textContent = d ? 'أدخل قراءة جديدة' : 'احسب رصيدي'
  $('deletion').hidden = true
  $('remove').hidden = snapshot.token == null
  $('storageNote').textContent = message || ({invalid:'تعذّر قراءة البيانات المحفوظة. امسحها وابدأ من جديد.',
    disabled:'الحفظ غير متاح في هذا المتصفح. يمكنك الحساب دون حفظ.'}[snapshot.error] || '')
  show('home')
}

function clearError() {
  $('error').textContent = ''
  for (const key of fields) $(key).removeAttribute('aria-invalid')
}

function start(example) {
  trial = example
  const d = example ? sample : {opening:'0',payment:'0', ...snapshot.data}
  for (const key of fields) $(key).value = d[key] ?? ''
  $('debt').checked = d.opening.startsWith('-')
  $('opening').value = d.opening.replace('-','')
  $('remember').checked = false
  clearError()
  show('entry')
}

$('inputs').addEventListener('input', clearError)
$('inputs').addEventListener('submit', event => {
  event.preventDefault()
  clearError()
  const raw = Object.fromEntries(fields.map(key => [key,$(key).value.trim()]))
  if ($('debt').checked && !/^[-−]/.test(raw.opening)) raw.opening = '-' + raw.opening
  const r = calculate(raw)
  if (r.error) {
    const messages = {
      decrease:'القراءة الحالية أقل من السابقة. راجع القراءتين.',
      zero:'سعر الكيلو يجب أن يكون أكبر من صفر.',
      limit:'الرصيد خارج نطاق الحاسبة. راجع المبالغ.',
      format:'أدخل رقمًا صالحًا من ' + r.max + ' خانات كحد أقصى قبل الفاصلة ومنزلتين بعدها على الأكثر.'
    }
    $(r.error).setAttribute('aria-invalid','true')
    $('error').textContent = $(r.error).labels[0].textContent + ' — ' + messages[r.reason]
    $(r.error).focus()
    return
  }
  result = r
  $('usage').textContent = units(r.usage)
  $('charge').textContent = money(r.charge)
  rows('reviewData',[
    ['القراءة السابقة', kwh(r.previous)],['القراءة الحالية', kwh(r.current)],
    ['سعر الكيلوواط ساعة', price(r.rate)],
    [r.opening < 0 ? 'دين سابق' : 'رصيد سابق',price(Math.abs(r.opening))],
    ['دفعات جديدة',price(r.payment)]
  ])
  $('option').hidden = trial || !!snapshot.error
  $('temporary').textContent = trial ? 'هذا مثال للتجربة فقط. لن يغيّر بياناتك المحفوظة.' :
    snapshot.error ? 'هذا الحساب مؤقت. الحفظ غير متاح حاليًا.' : ''
  show('review')
})

$('confirm').onclick = () => {
  if (!$('result').hidden || !result) return
  const r = result
  let note = trial ? 'مثال تجريبي. لم تُحفظ أي أرقام.' : 'لم يُحفظ هذا الحساب على جهازك.'
  if (!trial && !snapshot.error && $('remember').checked) {
    const next = update(window, snapshot.token, r)
    if (next.error) {
      note = next.error === 'stale' ? 'تغيّرت البيانات في نافذة أخرى. لم يُحفظ حسابك. ارجع للرئيسية لمراجعتها.' :
        'تعذّر الحفظ. احتفظ بالنتيجة قبل المغادرة.'
      $('remember').checked = false
    } else {
      snapshot = next
      note = 'حُفظت القراءة والرصيد والسعر على جهازك. الدفعة القادمة تبدأ من صفر.'
    }
  } else if (!trial && snapshot.data) note += ' بقيت القيم المحفوظة سابقًا كما هي.'
  const due = r.status === 'due'
  $('resultTitle').textContent = due ? 'عليك مبلغ مستحق' :
    r.net ? 'بقي لك رصيد' : 'حسابك متوازن'
  $('total').classList.toggle('overdrawn',due)
  $('kind').textContent = due ? 'المطلوب سداده' : r.net ? 'الرصيد المتبقي' : 'لا رصيد ولا دين'
  $('amount').textContent = money(Math.abs(r.net))
  $('finalRead').textContent = 'من ' + units(r.previous) + ' إلى ' + kwh(r.current)
  rows('finalData',[
    ['الاستهلاك',kwh(r.usage)],['سعر الكيلوواط ساعة',price(r.rate)],
    [r.opening < 0 ? 'دين سابق' : 'رصيد سابق',price(Math.abs(r.opening))],
    ['دفعات جديدة',price(r.payment)],['تكلفة الاستهلاك',price(r.charge)]
  ])
  $('saved').textContent = note
  show('result')
}

$('remove').onclick = () => {
  $('deletion').hidden = false
  $('remove').hidden = true
  $('cancel').focus()
}
$('cancel').onclick = () => home()
$('erase').onclick = () => {
  const state = update(window, snapshot.token, null)
  home(state.error ? 'تعذّر المسح. راجع أحدث البيانات وحاول مجددًا.' : 'تمّ مسح البيانات المحفوظة.')
}
$('start').onclick = () => start(false)
$('example').onclick = () => start(true)
$('back').onclick = $('done').onclick = () => home()
$('correct').onclick = $('edit').onclick = () => show('entry')
home()
