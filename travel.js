'use strict';

const dayMs = 86400000;
function japanDay(now) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}

function tripDay(now) {
  return 1 + (Date.parse(japanDay(now)) - Date.UTC(2027, 0, 25)) / dayMs;
}

function setTrip(now) {
  const day = tripDay(now);
  const clock = document.getElementById('trip-clock');
  const start = document.getElementById('start-trip');
  const select = document.getElementById('day-select');
  const current = document.getElementById('day-' + day);
  document.querySelector('.day.today')?.classList.remove('today');
  clock.hidden = false;
  start.href = current ? '#' + current.id : '#shiga';
  if (current) {
    current.classList.add('today');
    clock.textContent = '今天 · DAY 0' + day + '　' + current.querySelector('h3').textContent;
    start.textContent = '看今日行程 ↓';
    select.options[0].textContent = '選擇日期 · 今天 Day ' + day;
  } else {
    clock.textContent = day < 1 ? '距離出發還有 ' + (1 - day) + ' 天' : '八天七夜，冬日回憶';
    start.textContent = day < 1 ? '展開每日行程 ↓' : '回顧行程 ↓';
    select.options[0].textContent = '跳至每日行程';
  }
  if (location.hash.match(/^#day-[1-8]$/)) select.value = location.hash.slice(1);
  else select.value = '';
}

const weatherURL = 'https://api.open-meteo.com/v1/forecast?latitude=35.07,35.213,35.01&longitude=135.87,135.894,135.76&elevation=95,1108,45&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_min,temperature_2m_max,snowfall_sum&wind_speed_unit=ms&timezone=Asia%2FTokyo&forecast_days=7';
const places = ['滋賀・大津', '打見山頂', '京都市區'];
const weather = document.getElementById('weather');
const message = document.getElementById('updated');
const refresh = document.getElementById('refresh');

function condition(code) {
  if (code === 0) return '晴朗';
  if (code === 1) return '晴時多雲';
  if (code === 2) return '多雲';
  if (code === 3) return '陰天';
  if ([45, 48].includes(code)) return '有霧';
  if ([56, 57, 66, 67].includes(code)) return '凍雨';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '降雪';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return '有雨';
  if ([95, 96, 99].includes(code)) return '雷雨';
  return '天氣待確認';
}

function measure(value, unit) {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 + unit : '—';
}

function add(parent, tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

function drawWeather(data) {
  if (!Array.isArray(data) || data.length !== 3) throw Error('Incomplete forecast');
  const cards = document.createDocumentFragment();
  data.forEach(({current, daily}, i) => {
    if (!Number.isFinite(current.temperature_2m) || daily.time[0] !== japanDay(new Date())) {
      throw Error('Missing or stale weather');
    }
    const card = add(cards, 'article');
    add(card, 'h3', places[i]);
    add(card, 'strong', measure(current.temperature_2m, '°C'));
    add(card, 'span', condition(current.weather_code));
    add(card, 'p', '體感 ' + measure(current.apparent_temperature, '°C') +
        '　風速 ' + measure(current.wind_speed_10m, ' m/s'));
    if (i === 1) {
      add(card, 'p', '今日預估新雪 ' + measure(daily.snowfall_sum[0], ' cm'));
      add(card, 'small', '海拔約 1,108 m');
    }
  });
  const panel = add(cards, 'details');
  panel.open = weather.querySelector('details')?.open || false;
  add(panel, 'summary', '未來七天預報 · 最低／最高 °C');
  const table = add(panel, 'table');
  const top = add(add(table, 'thead'), 'tr');
  ['日期', '大津', '打見山', '京都'].forEach(label => add(top, 'th', label).scope = 'col');
  const body = add(table, 'tbody');
  data[1].daily.time.forEach((day, k) => {
    const row = add(body, 'tr');
    add(row, 'th', day.slice(5).replace('-', '/')).scope = 'row';
    data.forEach(({daily}) => {
      const cell = add(row, 'td');
      add(cell, 'span', condition(daily.weather_code[k]));
      add(cell, 'div', [daily.temperature_2m_min[k], daily.temperature_2m_max[k]]
        .map(v => Number.isFinite(v) ? Math.round(v) : '—').join(' / '));
    });
  });
  weather.replaceChildren(cards);
  weather.hidden = false;
  message.textContent = data[1].current.time.slice(5).replace('-', '/').replace('T', ' ') + ' 時段 ·';
}

let lastAttempt = 0;
async function updateWeather() {
  if (refresh.disabled) return;
  refresh.disabled = true;
  lastAttempt = Date.now();
  message.textContent = '讀取天氣中…';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(weatherURL, {signal:controller.signal, referrerPolicy:'no-referrer'});
    if (!response.ok) throw Error('Weather unavailable');
    drawWeather(await response.json());
  } catch {
    weather.hidden = true;
    message.textContent = '暫時讀不到天氣，請重試或直接查雪場公告。';
  } finally {
    clearTimeout(timer);
    refresh.disabled = false;
  }
}

let displayedDay;
function syncTrip() {
  if (document.hidden) return;
  const now = new Date();
  const changed = japanDay(now) !== displayedDay;
  if (changed) {
    displayedDay = japanDay(now);
    setTrip(now);
  }
  if (changed || Date.now() - lastAttempt >= 900000) updateWeather();
}
refresh.hidden = false;
refresh.addEventListener('click', updateWeather);
window.addEventListener('online', updateWeather);
window.addEventListener('hashchange', () => setTrip(new Date()));
document.addEventListener('visibilitychange', syncTrip);
window.addEventListener('pageshow', syncTrip);
setInterval(syncTrip, 60000);
syncTrip();
