const KEY = 'kansai-winter-2027-v1';
let state = {checks:{},budget:{},rate:'',notes:''};
let storageOK = true;
try { const saved=JSON.parse(localStorage.getItem(KEY)||'null'); if(saved&&typeof saved==='object') { for(const k of ['checks','budget']) if(saved[k]&&typeof saved[k]==='object') state[k]=saved[k]; for(const k of ['rate','notes']) if(typeof saved[k]==='string') state[k]=saved[k]; } } catch { storageOK=false; }
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{storageOK=false;return false;}}
const $ = id=>document.getElementById(id);
const fmt = n=>new Intl.NumberFormat('zh-TW',{maximumFractionDigits:0}).format(n);
const valid = v=>typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0;
const budgetKeys = ['flight','airbnb','mimaru','apa_twd','car','esim_twd','road','ski','train','food'];
function totals(){let jpy=0,twd=0,count=0,jpyCount=0;for(const k of budgetKeys){const v=state.budget[k];if(valid(v)){count++;if(k==='flight'||k.endsWith('_twd'))twd+=Number(v);else{jpy+=Number(v);jpyCount++;}}}const r=Number(state.rate);return{jpy,twd,count,text:!count?'尚未填寫':(jpyCount===0||Number.isFinite(r)&&r>0)?'NT$ '+fmt(twd+jpy*(r||0)):'請填入換算匯率'};}
function renderBudget(){const t=totals();if($('budget-total')){$('budget-total').textContent=t.text;$('budget-count').textContent=t.count+' / '+budgetKeys.length+' 項已填寫';$('currency-totals').textContent=t.count?'已填金額：JPY '+fmt(t.jpy)+' + TWD '+fmt(t.twd):'尚未填寫金額';}if($('home-total')){$('home-total').textContent=t.text;$('home-total-note').textContent=t.count?'JPY '+fmt(t.jpy)+' + TWD '+fmt(t.twd)+' · '+t.count+' / '+budgetKeys.length+' 項（含約數）':'不將未知金額視為 0 元';}}
const boxes=[...document.querySelectorAll('[data-check]')];
const filterChecks = $('filter-checks');
function renderChecks() {
  if (!boxes.length) return;
  const pendingOnly = filterChecks.getAttribute('aria-pressed') === 'true';
  const done = boxes.filter(box => box.checked).length;
  $('check-count').textContent = done + ' / ' + boxes.length + ' 已完成';
  $('check-progress').max = boxes.length;
  $('check-progress').value = done;
  filterChecks.textContent = pendingOnly ? '顯示全部' : '只看待辦';
  boxes.forEach(box => { box.closest('.check').hidden = pendingOnly && box.checked; });
  document.querySelectorAll('.prep-group').forEach(group => {
    group.hidden = pendingOnly && !group.querySelector('input:not(:checked)');
  });
  $('all-ready').hidden = done !== boxes.length;
}
if (filterChecks) {
  filterChecks.hidden = false;
  filterChecks.addEventListener('click', () => {
    filterChecks.setAttribute('aria-pressed', String(filterChecks.getAttribute('aria-pressed') !== 'true'));
    renderChecks();
  });
}
boxes.forEach(el => {
  const saved = state.checks[el.dataset.check];
  el.checked = typeof saved === 'boolean' ? saved : el.defaultChecked;
  el.addEventListener('change', () => {
    state.checks[el.dataset.check] = el.checked;
    if (!save()) $('storage-info').textContent = '瀏覽器無法保存資料，離開頁面後勾選會消失。';
    const focused = document.activeElement === el;
    renderChecks();
    if (focused && el.closest('.check').hidden) {
      const remaining = boxes.filter(box => !box.checked);
      (remaining.find(box => boxes.indexOf(box) > boxes.indexOf(el)) || remaining.at(-1) || filterChecks).focus();
    }
  });
});
$('day-select')?.addEventListener('change',e=>{const id=e.target.value;if(id){location.hash=id;const target=$(id);target.scrollIntoView();target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}});
document.querySelectorAll('[data-budget]').forEach(el=>{el.value=valid(state.budget[el.dataset.budget])?state.budget[el.dataset.budget]:'';el.addEventListener('input',()=>{if(!el.validity.valid){$('budget-save').textContent='請輸入 0 或以上的整數金額。';return;}state.budget[el.dataset.budget]=el.value;const ok=save();renderBudget();$('budget-save').textContent=ok?'已儲存於此瀏覽器':'無法保存；請另外備份金額。';});});
if($('rate')){$('rate').value=state.rate;$('rate').addEventListener('input',e=>{if(!e.target.validity.valid){$('budget-save').textContent='請輸入大於 0、最多四位小數的匯率。';return;}state.rate=e.target.value;const ok=save();renderBudget();$('budget-save').textContent=ok?'已儲存於此瀏覽器':'無法保存；請另外備份匯率。';});}
if($('notes')){$('notes').value=state.notes;$('notes').addEventListener('input',e=>{state.notes=e.target.value;$('notes-save').textContent=save()?'已儲存於此瀏覽器':'無法保存；請複製筆記另存。';});}
$('print')?.addEventListener('click',()=>window.print());
if(!storageOK&&$('storage-info'))$('storage-info').textContent='瀏覽器儲存空間目前不可用；清單只保留在這次開啟的頁面。';
renderChecks();renderBudget();
