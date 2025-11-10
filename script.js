document.addEventListener('DOMContentLoaded', () => {
  const keyInput = document.getElementById('key-input');
  const btnValidate = document.getElementById('btn-validate');
  const logBox = document.getElementById('log');

  const loginSection = document.getElementById('login-section');
  const statusSection = document.getElementById('status-section');
  const functionsSection = document.getElementById('functions-section');

  const keyStatusSpan = document.getElementById('key-status');
  const countdownSpan = document.getElementById('countdown');

  const funcCheckboxes = document.querySelectorAll('input[type="checkbox"][data-func]');
  const btnLogout = document.getElementById('btn-logout');
  const btnOpenFF = document.getElementById('btn-open-ff');

  let countdownInterval = null;
  let bubbleInterval = null;

  let blacklistKeys = JSON.parse(localStorage.getItem('blacklistKeys') || '[]');

  function log(message) {
    const now = new Date();
    const time = now.toLocaleTimeString();
    if (logBox) {
      logBox.textContent = `[${time}] ${message}\n` + logBox.textContent;
    }
    console.log(`[LOG ${time}]`, message);
  }

  function showToast(msg, duration = 2200) {
    alert(msg);
  }

  function isBlacklisted(key) {
    if (!key) return false;
    return blacklistKeys.includes(key);
  }

  function addBlacklist(key) {
    if (!key) return;
    if (!blacklistKeys.includes(key)) {
      blacklistKeys.push(key);
      localStorage.setItem('blacklistKeys', JSON.stringify(blacklistKeys));
      log(`Added to blacklist: ${key}`);
    }
  }

  function validateKeyFormat(key) {
    if (!key || typeof key !== 'string') return false;
    if (!key.toUpperCase().startsWith('NARU-')) return false;
    const timePart = key.slice(5).trim().toUpperCase();
    // Các định dạng: số + m, D, M, Y
    const regex = /^(\d+)(M|D|Y|m)$/;
    return regex.test(timePart);
  }

  function getMillisFromKey(key) {
    const timePart = key.slice(5).trim().toUpperCase();
    const regex = /^(\d+)(M|D|Y|m)$/;
    const match = timePart.match(regex);
    if (!match) return 0;
    const num = parseInt(match[1], 10);
    const unit = match[2];
    switch (unit) {
      case 'm': return num * 60 * 1000;          // phút
      case 'M': return num * 24 * 60 * 60 * 1000; // ngày
      case 'D': return num * 30 * 24 * 60 * 60 * 1000; // tháng ~30 ngày
      case 'Y': return num * 365 * 24 * 60 * 60 * 1000; // năm
      default: return 0;
    }
  }

  function saveKey(key, ms) {
    const now = Date.now();
    const expireAt = now + ms;
    localStorage.setItem('app_key', key);
    localStorage.setItem('app_expire', expireAt.toString());
    log(`Saved key ${key} (expires in ${ms} ms)`);
  }

  function clearKeyStorage() {
    localStorage.removeItem('app_key');
    localStorage.removeItem('app_expire');
  }

  function clearKeyState() {
    clearKeyStorage();
    funcCheckboxes.forEach(chk => {
      chk.checked = false;
      chk.disabled = true;
    });
    updateFuncCheckboxes(false);
  }

  function isKeyValid() {
    const key = localStorage.getItem('app_key');
    const expire = Number(localStorage.getItem('app_expire') || 0);
    if (!key || !expire) return false;
    return Date.now() < expire;
  }

  function updateFuncCheckboxes(enabled) {
    funcCheckboxes.forEach(chk => {
      chk.disabled = !enabled;
      if (!enabled) chk.checked = false;
    });
  }

  function formatTime(ms) {
    if (ms <= 0) return "00:00:00";
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);

    countdownInterval = setInterval(() => {
      const expire = Number(localStorage.getItem('app_expire') || 0);
      const now = Date.now();
      const remain = expire - now;

      if (remain <= 0) {
        clearInterval(countdownInterval);
        log("🔴 Key đã hết hạn. Vui lòng nhập lại key mới.");
        if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
        if (countdownSpan) countdownSpan.textContent = "00:00:00";
        updateFuncCheckboxes(false);
        if (functionsSection) functionsSection.classList.add('hidden');
        if (statusSection) statusSection.classList.add('hidden');
        if (loginSection) loginSection.classList.remove('hidden');
        clearKeyState();
        showToast('Key đã hết hạn', 3500);
        return;
      }

      if (countdownSpan) countdownSpan.textContent = formatTime(remain);
    }, 1000);
  }

  function openAppWithKey(key) {
    log(`✅ Key hợp lệ: ${key}`);
    if (keyStatusSpan) keyStatusSpan.textContent = "ONLINE";
    if (statusSection) statusSection.classList.remove('hidden');
    if (functionsSection) functionsSection.classList.remove('hidden');
    if (loginSection) loginSection.classList.add('hidden');
    updateFuncCheckboxes(true);
    showToast('Đăng nhập thành công', 1500);
    startCountdown();
  }

  // Sự kiện xác nhận key
  btnValidate.addEventListener('click', () => {
    const rawKey = (keyInput.value || '').trim().toUpperCase();
    if (!rawKey) {
      log("⚠️ Vui lòng nhập key!");
      showToast('Vui lòng nhập key');
      return;
    }
    if (!validateKeyFormat(rawKey)) {
      log("❌ Key không hợp lệ!");
      showToast('Key không hợp lệ! Ví dụ NARU-30m, NARU-1D, NARU-1M, NARU-1Y');
      return;
    }
    if (isBlacklisted(rawKey)) {
      showToast("Key đã bị khóa, liên hệ Admin");
      log("❌ Key bị cấm đăng nhập lại: " + rawKey);
      return;
    }
    const ms = getMillisFromKey(rawKey);
    if (!ms) {
      showToast("Key không hợp lệ (đơn vị thời gian không đúng)");
      return;
    }
    saveKey(rawKey, ms);
    openAppWithKey(rawKey);
  });

  // Checkbox bật/tắt chức năng
  funcCheckboxes.forEach(chk => {
    chk.addEventListener('change', () => {
      showToast(`${chk.checked ? 'Bật' : 'Tắt'} chức năng ${chk.dataset.func.toUpperCase()}`);
    });
  });

  // Đăng xuất key
  btnLogout.addEventListener('click', () => {
    const currentKey = localStorage.getItem('app_key');
    if (currentKey) {
      addBlacklist(currentKey);
    }
    clearKeyState();
    if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
    if (countdownSpan) countdownSpan.textContent = "00:00:00";
    if (functionsSection) functionsSection.classList.add('hidden');
    if (statusSection) statusSection.classList.add('hidden');
    if (loginSection) loginSection.classList.remove('hidden');
    showToast("Bạn đã đăng xuất. Key bị khóa.", 3000);
    log("🔴 Đã đăng xuất key. Key này sẽ không thể đăng nhập lại.");
  });

  // Mở Free Fire
  btnOpenFF.addEventListener('click', () => {
    window.open('freefire://', '_blank') || alert('Không mở được Free Fire!');
  });

  // Khởi tạo khi load trang
  if (isKeyValid()) {
    const key = localStorage.getItem('app_key');
    if (isBlacklisted(key)) {
      clearKeyState();
      log("⚠️ Key hiện tại đã bị khóa do đăng xuất trước đó.");
      showToast('Key hiện tại đã bị khóa', 3000);
    } else {
      openAppWithKey(key);
    }
  } else {
    clearKeyState();
    if (keyStatusSpan) keyStatusSpan.textContent = "OFFLINE";
    if (statusSection) statusSection.classList.add('hidden');
    if (functionsSection) functionsSection.classList.add('hidden');
    if (loginSection) loginSection.classList.remove('hidden');
  }

});