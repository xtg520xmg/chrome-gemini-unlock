#!/usr/bin/env node
/**
 * Chrome Gemini AI 解锁工具
 * 跨平台支持 Windows / macOS
 *
 * 用法:
 *   node unlock.js --check   检测环境和当前配置
 *   node unlock.js --kill    强制关闭 Chrome 进程
 *   node unlock.js --unlock  修改 Local State 配置文件
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

// ======================== 路径检测 ========================

function getLocalStatePath() {
  const home = os.homedir();
  const platform = os.platform();

  if (platform === 'win32') {
    return path.join(home, 'AppData', 'Local', 'Google', 'Chrome', 'User Data', 'Local State');
  } else if (platform === 'darwin') {
    return path.join(home, 'Library', 'Application Support', 'Google', 'Chrome', 'Local State');
  } else {
    return path.join(home, '.config', 'google-chrome', 'Local State');
  }
}

// ======================== Chrome 进程检测 ========================

function getChromePids() {
  const platform = os.platform();
  try {
    if (platform === 'win32') {
      const output = execSync('tasklist /FO CSV /NH', { encoding: 'utf8' });
      return output.split('\n')
        .filter(line => /chrome\.exe/i.test(line))
        .map(line => {
          const match = line.match(/"(\d+)"/);
          return match ? match[1] : null;
        })
        .filter(Boolean);
    } else {
      const output = execSync('pgrep -x "Google Chrome"', { encoding: 'utf8' }).trim();
      return output ? output.split('\n').filter(Boolean) : [];
    }
  } catch {
    return [];
  }
}

function killChrome() {
  const platform = os.platform();
  try {
    if (platform === 'win32') {
      execSync('taskkill /F /IM chrome.exe 2>nul', { stdio: 'ignore' });
    } else {
      execSync('pkill -x "Google Chrome" 2>/dev/null || true', { stdio: 'ignore' });
    }
    // 等待进程完全退出
    let retries = 10;
    while (retries > 0 && getChromePids().length > 0) {
      execSync('sleep 0.5 2>/dev/null || ping -n 2 127.0.0.1 >nul 2>&1');
      retries--;
    }
    return getChromePids().length === 0;
  } catch {
    return false;
  }
}

// ======================== 配置文件操作 ========================

function readLocalState(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function writeLocalState(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data), 'utf8');
}

function setNestedKey(obj, key, value) {
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    if (key in obj) {
      const old = obj[key];
      obj[key] = value;
      return { old, new: value };
    }
    for (const v of Object.values(obj)) {
      const result = setNestedKey(v, key, value);
      if (result) return result;
    }
  }
  return null;
}

function findNestedKey(obj, key, prefix) {
  prefix = prefix || '';
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj)) {
      const fullKey = prefix ? prefix + '.' + k : k;
      if (k === key) return { path: fullKey, value: v };
      const result = findNestedKey(v, key, fullKey);
      if (result) return result;
    }
  }
  return null;
}

// ======================== 命令实现 ========================

function cmdCheck() {
  const platform = os.platform();
  const platformName = platform === 'win32' ? 'Windows' : platform === 'darwin' ? 'macOS' : 'Linux';
  const filePath = getLocalStatePath();

  console.log('========== Chrome Gemini 解锁工具 ==========\n');
  console.log('操作系统: ' + platformName);
  console.log('配置路径: ' + filePath);

  // 检查文件是否存在
  if (!fs.existsSync(filePath)) {
    console.log('\n[错误] Local State 文件不存在！请确认已安装 Chrome。');
    process.exit(1);
  }
  console.log('文件状态: 存在');

  // 检查 Chrome 进程
  const pids = getChromePids();
  if (pids.length > 0) {
    console.log('Chrome 状态: 运行中（' + pids.length + ' 个进程）');
    console.log('  ⚠ 需要先关闭 Chrome 才能修改配置！');
  } else {
    console.log('Chrome 状态: 未运行');
  }

  // 读取当前配置
  try {
    const data = readLocalState(filePath);

    console.log('\n--- 当前配置值 ---');

    const country = data.variations_country;
    console.log('variations_country: ' + JSON.stringify(country));

    const permCountry = data.variations_permanent_consistency_country;
    console.log('variations_permanent_consistency_country: ' + JSON.stringify(permCountry));

    const glic = findNestedKey(data, 'is_glic_eligible');
    if (glic) {
      console.log('is_glic_eligible (' + glic.path + '): ' + JSON.stringify(glic.value));
    } else {
      console.log('is_glic_eligible: 未找到');
    }

    // 判断是否需要修改
    console.log('\n--- 状态评估 ---');
    let needFix = false;
    if (country !== 'us') {
      console.log('  ✗ variations_country 需要修改');
      needFix = true;
    } else {
      console.log('  ✓ variations_country 已为 us');
    }

    const permCountryVal = Array.isArray(permCountry) ? permCountry[permCountry.length - 1] : permCountry;
    if (permCountryVal !== 'us') {
      console.log('  ✗ variations_permanent_consistency_country 需要修改');
      needFix = true;
    } else {
      console.log('  ✓ variations_permanent_consistency_country 已为 us');
    }

    if (glic && glic.value !== true) {
      console.log('  ✗ is_glic_eligible 需要修改');
      needFix = true;
    } else if (glic) {
      console.log('  ✓ is_glic_eligible 已为 true');
    }

    if (needFix) {
      console.log('\n→ 运行 --unlock 进行修改');
    } else {
      console.log('\n→ 配置已就绪，无需修改');
    }
  } catch (err) {
    console.log('\n[错误] 读取配置文件失败: ' + err.message);
    process.exit(1);
  }
}

function cmdKill() {
  const pids = getChromePids();
  if (pids.length === 0) {
    console.log('Chrome 未运行，无需关闭。');
    return;
  }

  console.log('正在关闭 Chrome（' + pids.length + ' 个进程）...');
  const success = killChrome();

  if (success) {
    console.log('Chrome 已完全关闭。');
  } else {
    console.log('⚠ 部分进程可能仍在运行，请手动检查。');
  }
}

function cmdUnlock() {
  const filePath = getLocalStatePath();

  if (!fs.existsSync(filePath)) {
    console.log('[错误] Local State 文件不存在！请确认已安装 Chrome。');
    process.exit(1);
  }

  // 检查 Chrome 是否运行
  const pids = getChromePids();
  if (pids.length > 0) {
    console.log('[警告] Chrome 正在运行！修改可能被覆盖。');
    console.log('请先关闭 Chrome，或运行 --kill 强制关闭。');
    process.exit(1);
  }

  console.log('正在修改 Local State 配置文件...\n');

  try {
    const data = readLocalState(filePath);

    // 修改 variations_country
    const oldCountry = data.variations_country;
    data.variations_country = 'us';
    console.log('variations_country: ' + JSON.stringify(oldCountry) + ' → "us"');

    // 修改 variations_permanent_consistency_country
    const oldPermCountry = data.variations_permanent_consistency_country;
    if (Array.isArray(oldPermCountry)) {
      data.variations_permanent_consistency_country = oldPermCountry.map(v => v === 'cn' ? 'us' : v);
    } else {
      data.variations_permanent_consistency_country = 'us';
    }
    console.log('variations_permanent_consistency_country: ' + JSON.stringify(oldPermCountry) + ' → ' + JSON.stringify(data.variations_permanent_consistency_country));

    // 修改 is_glic_eligible
    const glic = findNestedKey(data, 'is_glic_eligible');
    if (glic) {
      const oldGlic = glic.value;
      setNestedKey(data, 'is_glic_eligible', true);
      console.log('is_glic_eligible (' + glic.path + '): ' + JSON.stringify(oldGlic) + ' → true');
    } else {
      console.log('is_glic_eligible: 未找到该字段（可能需要在 chrome://flags 中手动开启 #glic）');
    }

    // 保存
    writeLocalState(filePath, data);
    console.log('\n✓ 配置文件已保存！');

    console.log('\n========== 后续步骤 ==========');
    console.log('1. 连接美国节点的 VPN');
    console.log('2. 打开 Chrome 浏览器');
    console.log('3. 访问 chrome://settings/ai 确认 AI 菜单已出现');
    console.log('4. 如图标再次消失，请关闭 Google 账号同步后重新运行 --unlock');

  } catch (err) {
    console.log('[错误] 修改配置文件失败: ' + err.message);
    process.exit(1);
  }
}

// ======================== 入口 ========================

const args = process.argv.slice(2);
const flag = args[0];

switch (flag) {
  case '--check':
    cmdCheck();
    break;
  case '--kill':
    cmdKill();
    break;
  case '--unlock':
    cmdUnlock();
    break;
  default:
    console.log('Chrome Gemini AI 解锁工具\n');
    console.log('用法:');
    console.log('  node unlock.js --check    检测环境和当前配置');
    console.log('  node unlock.js --kill     强制关闭 Chrome 进程');
    console.log('  node unlock.js --unlock   修改配置文件解锁 Gemini');
    break;
}
