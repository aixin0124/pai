// Mock Web Demo Script: simulate health data, recommendations, history & simple admin list.
const state = {
  mock: true,
  offline: false,
  heartRate: 72,
  respiratory: 18,
  hrSeries: [],
  admins: ['admin'],
  history: [] // {time, heartRate, respiratory, source, list[]}
};

const MAX_POINTS = 40;
const MAX_HISTORY = 20;
let hrTimer = null;

function $(sel){ return document.querySelector(sel); }
function $all(sel){ return Array.from(document.querySelectorAll(sel)); }

function switchPage(id){
  $all('.page').forEach(p=> p.classList.remove('active'));
  $('#page-' + id).classList.add('active');
  $all('nav button').forEach(b=> b.classList.toggle('active', b.dataset.page===id));
  if(id==='history') renderHistory();
  if(id==='admin') renderAdmin();
}

function startMock(){
  if(hrTimer) return;
  hrTimer = setInterval(()=>{
    state.heartRate = 60 + Math.round(Math.random()*40);
    state.respiratory = 16 + Math.round(Math.random()*6);
    pushHeart(state.heartRate);
    updateVitals();
    drawChart();
  }, 3000);
}

function stopMock(){ if(hrTimer){ clearInterval(hrTimer); hrTimer=null; } }

function pushHeart(v){
  state.hrSeries.push(v);
  if(state.hrSeries.length>MAX_POINTS) state.hrSeries.shift();
}

function updateVitals(){
  $('#hrVal').textContent = state.heartRate;
  $('#rrVal').textContent = state.respiratory;
  $('#modeLabel').textContent = state.mock ? 'Mock' : (state.offline? 'Offline':'Real');
}

function recommend(){
  const payload = { heartRate: state.heartRate, respiratoryRate: state.respiratory };
  // server attempt (simulated) unless offline
  let source = 'server';
  let rec = null;
  if(state.offline){
    source = 'local';
  } else {
    // simulate 50% server fail
    if(Math.random()<0.5){
      rec = serverLogic(payload);
    } else {
      source='local';
    }
  }
  if(!rec){ rec = localAI(payload); }
  const time = Date.now();
  state.history.unshift({ time, heartRate: state.heartRate, respiratory: state.respiratory, source, list: rec });
  if(state.history.length>MAX_HISTORY) state.history.length = MAX_HISTORY;
  renderRecommendation(rec, source, time);
}

function serverLogic({heartRate, respiratoryRate}){
  if(heartRate>95) return ['呼吸放松训练','冥想 5 分钟'];
  if(heartRate<55) return ['慢走热身','伸展运动'];
  if(respiratoryRate>22) return ['室外慢走','听舒缓音乐'];
  return ['适度散步','补水休息'];
}

function localAI({heartRate, respiratoryRate}){
  if(heartRate>90) return ['放松呼吸训练','轻音乐冥想'];
  if(heartRate<55) return ['慢走热身','拉伸运动'];
  return ['适度散步','补水休息'];
}

function renderRecommendation(list, source, time){
  $('#recommendBox').classList.remove('hidden');
  $('#sourceTag').textContent = source==='server'? '(服务器)' : '(本地兜底)';
  const ul = $('#recommendList');
  ul.innerHTML = '';
  list.forEach(li=> {
    const el = document.createElement('li');
    el.textContent = li;
    ul.appendChild(el);
  });
  $('#recommendTime').textContent = new Date(time).toLocaleTimeString();
  renderHistory();
}

function renderHistory(){
  const tbody = $('#historyTable tbody');
  if(!tbody) return;
  tbody.innerHTML='';
  state.history.forEach(h=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${new Date(h.time).toLocaleTimeString()}</td><td>${h.heartRate}</td><td>${h.respiratory}</td><td>${h.source}</td><td>${h.list.join('、')}</td>`;
    tbody.appendChild(tr);
  });
}

function renderAdmin(){
  const ul = $('#adminList');
  if(!ul) return;
  ul.innerHTML='';
  state.admins.forEach(name=>{
    const li = document.createElement('li');
    li.innerHTML = `<span>${name}</span><button data-del="${name}" class="small danger">删除</button>`;
    ul.appendChild(li);
  });
}

function drawChart(){
  const canvas = document.getElementById('chart');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h=canvas.height;
  ctx.fillStyle = '#101820'; ctx.fillRect(0,0,w,h);
  if(state.hrSeries.length<2) return;
  const max = Math.max(...state.hrSeries, 100);
  const min = Math.min(...state.hrSeries, 40);
  const range = Math.max(1, max-min);
  ctx.strokeStyle = '#ff4d4f'; ctx.lineWidth=2; ctx.beginPath();
  state.hrSeries.forEach((v,i)=>{
    const x = (i/(state.hrSeries.length-1))*(w-10)+5;
    const y = h - ((v-min)/range)*(h-20) - 10;
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();
  ctx.fillStyle='#888'; ctx.font='12px sans-serif';
  ctx.fillText(`${min}`,5,h-5); ctx.fillText(`${max}`,5,12);
}

function exportHistory(){
  const box = $('#exportBox');
  box.textContent = JSON.stringify(state.history,null,2);
  box.classList.remove('hidden');
}

function initEvents(){
  document.querySelectorAll('nav button').forEach(btn=>{
    btn.addEventListener('click', ()=> switchPage(btn.dataset.page));
  });
  $('#btnRecommend')?.addEventListener('click', recommend);
  $('#btnClearHistory')?.addEventListener('click', ()=> { state.history=[]; renderHistory(); });
  $('#btnAddAdmin')?.addEventListener('click', ()=> {
    const name = $('#adminName').value.trim();
    if(name){ state.admins.push(name); $('#adminName').value=''; renderAdmin(); }
  });
  document.addEventListener('click', e=>{
    const target = e.target;
    if(target.matches('button[data-del]')){
      const name = target.getAttribute('data-del');
      state.admins = state.admins.filter(a=> a!==name); renderAdmin();
    }
  });
  $('#chkMock')?.addEventListener('change', e=> { state.mock = e.target.checked; if(state.mock) startMock(); else stopMock(); updateVitals(); });
  $('#chkOffline')?.addEventListener('change', e=> { state.offline = e.target.checked; updateVitals(); });
  $('#btnExportHistory')?.addEventListener('click', exportHistory);
}

function init(){
  switchPage('home');
  startMock();
  updateVitals();
  drawChart();
}

initEvents();
init();

// 提示：可打开浏览器开发者工具，使用设备模拟器（手机尺寸）截图。