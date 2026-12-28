// The old game and its vault are read-only here. Keep this list in sync with Y60.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const status = text => { $('status').textContent = text; };
  const target = 'https://demo3.537sonic.cc', protocol = 'rider23.transfer.v1';
  if (self !== top || location.origin !== 'https://demo2.537sonic.cc') {
    status('請直接在 Demo 2 開啟存檔頁面。'); return;
  }
  const names = ['taiwan_rider_save_v1','taiwan-rider.island.19','taiwan-rider.island.departure.v2',
    'taiwan-rider-bends-18','taiwan-rider-ring-photos-1','tr18.dash','tr18.advice','tr18.lean',
    'tr18.music','tr18.street','tr18.voices','tr18.voiceTone'];
  function snapshot() {
    const values = {};
    for (const name of names) {
      for (const version of [23,22,21,20]) {
        const raw = localStorage.getItem((version === 20 ? '' : 'taiwan-rider.' + version + '/') + name);
        if (raw === null) continue;
        // A tombstone intentionally suppresses every older edition.
        if (raw !== '\0') values[name] = raw;
        break;
      }
    }
    return {format:protocol, values};
  }
  let data;
  try { data = snapshot(); }
  catch { status('無法讀取舊版存檔。請確認此瀏覽器允許網站儲存資料。'); return; }
  const fields = Object.keys(data.values);
  if (!fields.length) {
    status('這個瀏覽器沒有找到舊版紀錄。請使用原來騎乘的裝置和瀏覽器。'); return;
  }
  const categories = ['關卡成績','環島進度','出發設定','北宜相簿','環島相簿','儀表、操控或聲音設定']
    .filter((_,i) => i < 5 ? fields.includes(names[i]) : fields.some(k => k.startsWith('tr18.')));
  status('可以複製的資料\n' + categories.join('、'));
  $('download').hidden = false;
  $('download').onclick = () => {
    const a = document.createElement('a');
    const blobURL = URL.createObjectURL(new Blob([JSON.stringify(data)], {type:'application/json'}));
    a.href = blobURL;
    a.download = 'taiwan-rider-23-demo2-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
    a.click();
    setTimeout(URL.revokeObjectURL.bind(URL), 30000, blobURL);
  };
  const token = location.hash.slice(1), receiver = window.opener;
  if (!receiver || !/^[a-f0-9]{32}$/.test(token)) return;
  history.replaceState(null, '', location.pathname);
  let allowed = false, sent = false;
  function notify(action, payload) {
    receiver.postMessage({protocol,token,action,payload}, target);
  }
  window.addEventListener('message', e => {
    if (e.origin !== target || e.source !== receiver || e.data?.protocol !== protocol || e.data.token !== token) return;
    if (e.data.action === 'ready' && !sent) {
      allowed = true; $('send').hidden = false;
    } else if (e.data.action === 'received' && sent) {
      status('已送到新版。請回到 Demo 3 勾選要帶入的項目。');
      window.close();
    }
  });
  $('send').onclick = () => {
    if (!allowed || sent || receiver.closed) {
      status('新版連線已中斷。請重新開啟，或下載備份檔。'); return;
    }
    sent = true; $('send').hidden = true;
    status('已送出。請回到新版確認，若未收到可改用備份檔。');
    notify('preview', data);
  };
  notify('hello');
})();
