const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const iconMap = {
  text: 'Aa', calc: '%', image: '▧', student: '∑', content: '✦', pdf: 'PDF', date: '◷'
};
const categories = [
  { id: 'all', label: 'كل الأدوات' },
  { id: 'text', label: 'النصوص' },
  { id: 'calc', label: 'الحسابات' },
  { id: 'image', label: 'الصور' },
  { id: 'student', label: 'الطلاب' },
  { id: 'content', label: 'صنّاع المحتوى' },
  { id: 'pdf', label: 'PDF' }
];
const tools = [
  { id: 'word-counter', category: 'text', title: 'عداد الكلمات والحروف', description: 'اعرف عدد الكلمات والحروف في نصك فورًا.', color: 'mint', ready: true },
  { id: 'text-cleaner', category: 'text', title: 'تنظيف النصوص', description: 'نظّف ورتّب النصوص وانسخ النتيجة بسهولة.', color: 'mint', ready: true },
  { id: 'percentage', category: 'calc', title: 'حاسبة النسبة المئوية', description: 'احسب النسبة من أي رقم خلال ثوانٍ.', color: 'yellow', ready: true },
  { id: 'discount', category: 'calc', title: 'حاسبة الخصم', description: 'اعرف السعر النهائي ومقدار ما وفّرته.', color: 'yellow', ready: true },
  { id: 'age', category: 'calc', title: 'حاسبة العمر', description: 'احسب عمرك بالسنوات والأشهر والأيام.', color: 'yellow', ready: true },
  { id: 'date-diff', category: 'student', title: 'الفرق بين تاريخين', description: 'اعرف المدة بين تاريخين بدقة.', color: 'blue', ready: true },
  { id: 'unit-converter', category: 'calc', title: 'محول الوحدات', description: 'حوّل الطول والوزن والحرارة والبيانات.', color: 'blue', ready: true },
  { id: 'image-resize', category: 'image', title: 'تغيير أبعاد الصور', description: 'غيّر أبعاد صورك محليًا مع معاينة فورية.', color: 'coral', ready: true },
  { id: 'image-compress', category: 'image', title: 'ضغط الصور', description: 'قلّل حجم الصورة مع التحكم بالجودة.', color: 'coral', ready: true },
  { id: 'content-ideas', category: 'content', title: 'أفكار للمحتوى', description: 'مجموعة أفكار تساعدك تبدأ منشورك التالي.', color: 'purple', ready: false },
  { id: 'pdf-merge', category: 'pdf', title: 'دمج ملفات PDF', description: 'اجمع ملفاتك في ملف PDF واحد.', color: 'blue', ready: false },
  { id: 'pdf-to-image', category: 'pdf', title: 'تحويل PDF إلى صور', description: 'حوّل صفحات PDF إلى صور بسهولة.', color: 'coral', ready: false }
];

let selectedCategory = 'all';
let searchTerm = '';
let favorites = JSON.parse(localStorage.getItem('adwatk-favorites') || '[]');
let imageState = { file: null, image: null, objectUrl: null };

const categoryFor = id => categories.find(category => category.id === id)?.label || '';
const toolById = id => tools.find(tool => tool.id === id);
const escapeHtml = value => String(value ?? '').replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));

function renderCategories() {
  $('#category-pills').innerHTML = categories.map(category => `<button class="category-pill ${selectedCategory === category.id ? 'active' : ''}" data-category="${category.id}">${category.label}</button>`).join('');
  $$('#category-pills .category-pill').forEach(button => button.addEventListener('click', () => {
    selectedCategory = button.dataset.category;
    renderCategories();
    renderTools();
  }));
}

function filteredTools() {
  return tools.filter(tool => {
    const categoryMatch = selectedCategory === 'all' || tool.category === selectedCategory;
    const searchMatch = !searchTerm || `${tool.title} ${tool.description} ${categoryFor(tool.category)}`.toLowerCase().includes(searchTerm.toLowerCase());
    return categoryMatch && searchMatch;
  });
}

function renderTools() {
  const visible = filteredTools();
  $('#results-count').textContent = `${visible.length} أداة`;
  $('#tools-grid').innerHTML = visible.map(tool => {
    const isFavorite = favorites.includes(tool.id);
    return `<article class="tool-card ${tool.ready ? '' : 'soon'}" data-tool="${tool.id}" tabindex="${tool.ready ? '0' : '-1'}">
      <div class="tool-card-head"><span class="tool-icon ${tool.color}">${iconMap[tool.category]}</span><button class="tool-favorite ${isFavorite ? 'active' : ''}" data-favorite="${tool.id}" aria-label="${isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}">${isFavorite ? '♥' : '♡'}</button></div>
      <h3>${tool.title}</h3><p>${tool.description}</p>
      <div class="tool-card-foot"><span class="tool-category">${categoryFor(tool.category)}</span>${tool.ready ? '<span class="tool-arrow">←</span>' : '<span class="soon-badge">قريبًا</span>'}</div>
    </article>`;
  }).join('');
  $('#empty-state').hidden = visible.length > 0;
  $$('#tools-grid .tool-card[data-tool]').forEach(card => {
    if (toolById(card.dataset.tool).ready) {
      card.addEventListener('click', event => { if (!event.target.closest('[data-favorite]')) openTool(card.dataset.tool); });
      card.addEventListener('keydown', event => { if (event.key === 'Enter') openTool(card.dataset.tool); });
    }
  });
  $$('[data-favorite]').forEach(button => button.addEventListener('click', event => { event.stopPropagation(); toggleFavorite(button.dataset.favorite); }));
}

function toggleFavorite(id) {
  favorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
  localStorage.setItem('adwatk-favorites', JSON.stringify(favorites));
  renderTools(); renderFavorites();
  showToast(favorites.includes(id) ? 'أضيفت الأداة إلى مفضلتك' : 'أزيلت الأداة من المفضلة');
}

function renderFavorites() {
  $('#favorite-count').textContent = favorites.length;
  $('#favorites-empty').hidden = favorites.length > 0;
  $('#favorite-list').innerHTML = favorites.map(id => {
    const tool = toolById(id); if (!tool) return '';
    return `<button class="favorite-item" data-open-favorite="${tool.id}"><span class="tool-icon ${tool.color}">${iconMap[tool.category]}</span><span>${tool.title}</span></button>`;
  }).join('');
  $$('[data-open-favorite]').forEach(button => button.addEventListener('click', () => openTool(button.dataset.openFavorite)));
}

function workspaceHeader(tool) {
  return `<div class="workspace-card-header"><div class="workspace-card-title"><span class="tool-icon ${tool.color}">${iconMap[tool.category]}</span><div><h2>${tool.title}</h2><p>${tool.description}</p></div></div><button class="close-workspace" id="close-workspace" aria-label="إغلاق الأداة">×</button></div>`;
}

function openTool(id) {
  const tool = toolById(id);
  if (!tool || !tool.ready) { showToast('هذه الأداة ستكون متاحة قريبًا'); return; }
  const card = $('#workspace-card');
  card.hidden = false; $('#workspace-empty').hidden = true;
  const views = {
    'word-counter': renderWordCounter,
    'text-cleaner': renderTextCleaner,
    'percentage': renderPercentage,
    'discount': renderDiscount,
    'age': renderAge,
    'date-diff': renderDateDiff,
    'unit-converter': renderUnitConverter,
    'image-resize': () => renderImageTool('image-resize'),
    'image-compress': () => renderImageTool('image-compress')
  };
  card.innerHTML = workspaceHeader(tool) + (views[id] ? views[id]() : '<p>هذه الأداة قيد التحضير.</p>');
  $('#close-workspace').addEventListener('click', closeWorkspace);
  $$('#workspace input, #workspace textarea, #workspace select').forEach(element => element.addEventListener('input', handleToolInput));
  if (id === 'image-resize' || id === 'image-compress') bindImageTool(id);
  if (id === 'unit-converter') populateUnits();
  $('#workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeWorkspace() { $('#workspace-card').hidden = true; $('#workspace-empty').hidden = false; }
function button(label, id = 'calculate') { return `<button class="button button-primary" id="${id}" type="button">${label}</button>`; }
function copyButton(target) { return `<button class="copy-button" data-copy-target="${target}" type="button">نسخ النتيجة</button>`; }

function renderWordCounter() {
  return `<div class="field full"><label for="counter-input">اكتب أو الصق النص هنا</label><textarea id="counter-input" placeholder="ابدأ بالكتابة..." spellcheck="true"></textarea></div><div class="stats-row"><div class="stat"><strong id="word-count">0</strong><span>كلمة</span></div><div class="stat"><strong id="char-count">0</strong><span>حرف</span></div><div class="stat"><strong id="char-no-space">0</strong><span>حرف بدون مسافات</span></div><div class="stat"><strong id="line-count">0</strong><span>سطر</span></div></div>`;
}
function updateWordCounter() {
  const text = $('#counter-input')?.value || '';
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  $('#word-count').textContent = words; $('#char-count').textContent = text.length; $('#char-no-space').textContent = text.replace(/\s/g, '').length; $('#line-count').textContent = text ? text.split(/\n/).length : 0;
}

function renderTextCleaner() {
  return `<div class="tool-form-grid"><div class="field full"><label for="clean-input">النص الذي تريد تنظيفه</label><textarea id="clean-input" placeholder="الصق النص هنا..."></textarea></div></div><div class="check-row"><label><input id="clean-spaces" type="checkbox" checked /> حذف المسافات الزائدة</label><label><input id="clean-empty" type="checkbox" /> حذف الأسطر الفارغة</label><label><input id="clean-sort" type="checkbox" /> ترتيب الأسطر أبجديًا</label></div><div class="workspace-actions">${button('تنظيف النص', 'clean-button')}<button class="button button-ghost" id="clean-copy" type="button">نسخ النتيجة</button></div><div class="result-box" id="clean-result" hidden><div class="result-label">النص بعد التنظيف</div><div id="clean-output" class="output-text" style="white-space:pre-wrap;font-size:12px;line-height:2"></div></div>`;
}
function cleanText() {
  const input = $('#clean-input').value; let lines = input.replace(/\r/g, '').split('\n');
  if ($('#clean-spaces').checked) lines = lines.map(line => line.replace(/[ \t]+/g, ' ').trim());
  if ($('#clean-empty').checked) lines = lines.filter(Boolean);
  if ($('#clean-sort').checked) lines = lines.filter(Boolean).sort((a, b) => a.localeCompare(b, 'ar'));
  const result = lines.join('\n'); $('#clean-output').textContent = result; $('#clean-result').hidden = false; return result;
}

function renderPercentage() { return `<div class="tool-form-grid"><div class="field"><label for="percent-value">النسبة المئوية</label><input id="percent-value" type="number" min="0" placeholder="مثال: 15" /></div><div class="field"><label for="percent-base">من الرقم</label><input id="percent-base" type="number" min="0" placeholder="مثال: 200" /></div></div><div class="workspace-actions">${button('احسب النسبة', 'percent-button')}</div><div class="result-box" id="percent-result" hidden><div class="result-label">النتيجة</div><div class="result-value" id="percent-output"></div></div>`; }
function calculatePercentage() { const percent = Number($('#percent-value').value); const base = Number($('#percent-base').value); $('#percent-result').hidden = false; $('#percent-output').textContent = Number.isFinite(percent) && Number.isFinite(base) ? `${formatNumber(base * percent / 100)} — ${formatNumber(percent)}٪ من ${formatNumber(base)}` : 'أدخل الرقمين أولًا'; }

function renderDiscount() { return `<div class="tool-form-grid"><div class="field"><label for="price-value">السعر الأصلي</label><input id="price-value" type="number" min="0" placeholder="مثال: 50000" /></div><div class="field"><label for="discount-value">نسبة الخصم ٪</label><input id="discount-value" type="number" min="0" max="100" placeholder="مثال: 20" /></div></div><div class="workspace-actions">${button('احسب السعر', 'discount-button')}</div><div class="result-box" id="discount-result" hidden><div class="result-label">السعر بعد الخصم</div><div class="result-value" id="discount-output"></div><div class="result-label" style="margin-top:8px">قيمة التوفير: <strong id="saving-output"></strong></div></div>`; }
function calculateDiscount() { const price = Number($('#price-value').value); const discount = Number($('#discount-value').value); const saving = price * discount / 100; $('#discount-result').hidden = false; $('#discount-output').textContent = Number.isFinite(price) && Number.isFinite(discount) ? formatNumber(price - saving) : 'أدخل السعر والخصم أولًا'; $('#saving-output').textContent = Number.isFinite(saving) ? formatNumber(saving) : '—'; }

function renderAge() { return `<div class="tool-form-grid"><div class="field"><label for="birth-date">تاريخ الميلاد</label><input id="birth-date" type="date" max="${new Date().toISOString().slice(0,10)}" /></div></div><div class="workspace-actions">${button('احسب عمري', 'age-button')}</div><div class="result-box" id="age-result" hidden><div class="result-label">عمرك التقريبي</div><div class="result-value" id="age-output"></div></div>`; }
function calculateAge() { const date = new Date($('#birth-date').value); const now = new Date(); if (Number.isNaN(date.getTime()) || date > now) { $('#age-result').hidden = false; $('#age-output').textContent = 'اختر تاريخ ميلاد صحيحًا'; return; } let years = now.getFullYear() - date.getFullYear(); let months = now.getMonth() - date.getMonth(); let days = now.getDate() - date.getDate(); if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); } if (months < 0) { years--; months += 12; } $('#age-result').hidden = false; $('#age-output').textContent = `${years} سنة، ${months} شهر، ${days} يوم`; }

function renderDateDiff() { return `<div class="tool-form-grid"><div class="field"><label for="date-from">من تاريخ</label><input id="date-from" type="date" /></div><div class="field"><label for="date-to">إلى تاريخ</label><input id="date-to" type="date" /></div></div><div class="workspace-actions">${button('احسب الفرق', 'date-diff-button')}</div><div class="result-box" id="date-diff-result" hidden><div class="result-label">المدة بين التاريخين</div><div class="result-value" id="date-diff-output"></div></div>`; }
function calculateDateDiff() { const from = new Date($('#date-from').value); const to = new Date($('#date-to').value); const days = Math.abs(Math.round((to - from) / 86400000)); $('#date-diff-result').hidden = false; $('#date-diff-output').textContent = Number.isFinite(days) ? `${formatNumber(days)} يوم — تقريبًا ${formatNumber(days / 7, 1)} أسبوع` : 'اختر التاريخين أولًا'; }

const conversion = { length: { label: 'الطول', units: { m: ['متر', 1], km: ['كيلومتر', 1000], cm: ['سنتيمتر', .01], ft: ['قدم', .3048], in: ['إنش', .0254] } }, weight: { label: 'الوزن', units: { kg: ['كيلوغرام', 1], g: ['غرام', .001], lb: ['رطل', .453592] } }, data: { label: 'البيانات', units: { mb: ['ميغابايت', 1], gb: ['غيغابايت', 1024], kb: ['كيلوبايت', .0009765625] } } };
function renderUnitConverter() { return `<div class="tool-form-grid"><div class="field"><label for="unit-type">نوع التحويل</label><select id="unit-type"><option value="length">الطول</option><option value="weight">الوزن</option><option value="data">البيانات</option></select></div><div class="field"><label for="unit-value">القيمة</label><input id="unit-value" type="number" placeholder="أدخل القيمة" /></div><div class="field"><label for="unit-from">من</label><select id="unit-from"></select></div><div class="field"><label for="unit-to">إلى</label><select id="unit-to"></select></div></div><div class="result-box"><div class="result-label">النتيجة</div><div class="result-value" id="unit-output">أدخل قيمة لترى التحويل</div></div>`; }
function populateUnits() { const type = $('#unit-type')?.value || 'length'; const units = conversion[type].units; ['#unit-from', '#unit-to'].forEach((selector, index) => { const select = $(selector); if (!select) return; select.innerHTML = Object.entries(units).map(([key, unit]) => `<option value="${key}">${unit[0]}</option>`).join(''); if (index === 1) select.selectedIndex = Math.min(1, select.options.length - 1); }); convertUnits(); }
function convertUnits() { const type = $('#unit-type')?.value || 'length'; const value = Number($('#unit-value')?.value); const from = $('#unit-from')?.value; const to = $('#unit-to')?.value; if (!Number.isFinite(value) || !from || !to) { if ($('#unit-output')) $('#unit-output').textContent = 'أدخل قيمة لترى التحويل'; return; } const units = conversion[type].units; const result = value * units[from][1] / units[to][1]; $('#unit-output').textContent = `${formatNumber(result)} ${units[to][0]}`; }

function renderImageTool(type) { const isResize = type === 'image-resize'; return `<div class="image-workspace"><label class="drop-zone" id="drop-zone" for="image-file"><input id="image-file" type="file" accept="image/*" /><span class="upload-icon">↑</span><strong id="drop-title">اختر صورة من جهازك</strong><span id="drop-hint">أو اسحبها إلى هنا — المعالجة محلية</span><img id="image-preview" class="image-preview" alt="معاينة الصورة" /></label><div class="image-side"><div class="field"><label for="image-width">العرض <span id="width-unit">بكسل</span></label><input id="image-width" type="number" min="1" placeholder="يتحدد تلقائيًا" /></div><div class="field"><label for="image-height">الارتفاع <span id="height-unit">بكسل</span></label><input id="image-height" type="number" min="1" placeholder="يتحدد تلقائيًا" /></div>${isResize ? '<label class="check-row" style="margin:0"><label><input id="lock-ratio" type="checkbox" checked /> الحفاظ على التناسب</label></label>' : '<div class="field"><label for="image-quality">الجودة <span class="range-value" id="quality-value">80٪</span></label><input id="image-quality" type="range" min="10" max="100" value="80" /></div>'}${button(isResize ? 'تغيير وتنزيل' : 'ضغط وتنزيل', 'image-process-button')}<p class="privacy-note"><span>✓</span> الصورة لا تغادر جهازك.</p></div></div><div class="result-box" id="image-result" hidden><div class="result-label">تم تجهيز الصورة</div><div class="result-value" id="image-output" style="font-size:15px"></div></div>`; }
function bindImageTool(type) { imageState = { file: null, image: null, objectUrl: null }; const zone = $('#drop-zone'); const input = $('#image-file'); input.addEventListener('change', () => loadImage(input.files[0])); zone.addEventListener('dragover', event => { event.preventDefault(); zone.classList.add('dragging'); }); zone.addEventListener('dragleave', () => zone.classList.remove('dragging')); zone.addEventListener('drop', event => { event.preventDefault(); zone.classList.remove('dragging'); loadImage(event.dataTransfer.files[0]); }); $('#image-process-button').addEventListener('click', () => processImage(type)); $('#image-quality')?.addEventListener('input', event => { $('#quality-value').textContent = `${event.target.value}٪`; }); $('#image-width')?.addEventListener('input', () => { if ($('#lock-ratio')?.checked && imageState.image) $('#image-height').value = Math.round(Number($('#image-width').value) / imageState.image.width * imageState.image.height); }); }
function loadImage(file) { if (!file || !file.type.startsWith('image/')) { showToast('اختر ملف صورة صالحًا'); return; } if (imageState.objectUrl) URL.revokeObjectURL(imageState.objectUrl); imageState.file = file; imageState.objectUrl = URL.createObjectURL(file); const image = new Image(); image.onload = () => { imageState.image = image; $('#image-preview').src = imageState.objectUrl; $('#image-preview').classList.add('visible'); $('#drop-title').textContent = file.name; $('#drop-hint').textContent = `${image.width} × ${image.height} بكسل — اضغط لاختيار صورة أخرى`; $('#image-width').value = image.width; $('#image-height').value = image.height; }; image.src = imageState.objectUrl; }
function processImage(type) { if (!imageState.image) { showToast('اختر صورة أولًا'); return; } const canvas = document.createElement('canvas'); const width = Math.max(1, Number($('#image-width').value) || imageState.image.width); const height = Math.max(1, Number($('#image-height').value) || imageState.image.height); canvas.width = width; canvas.height = height; canvas.getContext('2d').drawImage(imageState.image, 0, 0, width, height); const quality = type === 'image-compress' ? Number($('#image-quality').value) / 100 : 0.92; canvas.toBlob(blob => { const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `${type === 'image-compress' ? 'adwatk-compressed' : 'adwatk-resized'}.${imageState.file.type.includes('png') ? 'png' : 'jpg'}`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 500); $('#image-result').hidden = false; $('#image-output').textContent = `${formatBytes(blob.size)} — تم التنزيل`; showToast('تم تجهيز الصورة وتنزيلها'); }, 'image/jpeg', quality); }

function handleToolInput(event) { if (event.target.id === 'counter-input') updateWordCounter(); if (event.target.id === 'unit-type') populateUnits(); if (['unit-value', 'unit-from', 'unit-to'].includes(event.target.id)) convertUnits(); }
function formatNumber(value, decimals = 2) { return new Intl.NumberFormat('ar-IQ', { maximumFractionDigits: decimals }).format(value); }
function formatBytes(bytes) { if (!bytes) return '0 بايت'; const units = ['بايت', 'ك.ب', 'م.ب']; const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1); return `${formatNumber(bytes / (1024 ** index), 1)} ${units[index]}`; }
function showToast(message) { const toast = $('#toast'); toast.textContent = message; toast.classList.add('visible'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('visible'), 2400); }
async function copyText(text) { try { await navigator.clipboard.writeText(text); showToast('تم نسخ النتيجة'); } catch { showToast('تعذر النسخ تلقائيًا'); } }

$('#tool-search').addEventListener('input', event => { searchTerm = event.target.value.trim(); renderTools(); });
$('#clear-search').addEventListener('click', () => { $('#tool-search').value = ''; searchTerm = ''; selectedCategory = 'all'; renderCategories(); renderTools(); });
$('#announcement-close').addEventListener('click', event => event.currentTarget.closest('.announcement').remove());
$('#theme-toggle').addEventListener('click', () => { document.body.classList.toggle('dark'); localStorage.setItem('adwatk-theme', document.body.classList.contains('dark') ? 'dark' : 'light'); });
if (localStorage.getItem('adwatk-theme') === 'dark') document.body.classList.add('dark');
document.addEventListener('keydown', event => { if (event.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { event.preventDefault(); $('#tool-search').focus(); } });
document.addEventListener('click', event => { const copyTarget = event.target.closest('[data-copy-target]'); if (copyTarget) copyText($(copyTarget.dataset.copyTarget)?.textContent || ''); if (event.target.id === 'clean-button') cleanText(); if (event.target.id === 'clean-copy') copyText($('#clean-output')?.textContent || ''); if (event.target.id === 'percent-button') calculatePercentage(); if (event.target.id === 'discount-button') calculateDiscount(); if (event.target.id === 'age-button') calculateAge(); if (event.target.id === 'date-diff-button') calculateDateDiff(); });

renderCategories(); renderTools(); renderFavorites();
