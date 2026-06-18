# Chrome Gemini AI 解锁工具

在非官方支持地区（如中国大陆）解锁 Chrome 内置 Gemini AI 功能。

## 原理

Chrome 的 Glic 引擎会在启动和同步时检测用户所在地区。检测到非支持地区后，会将浏览器标记为"Ineligible"，隐藏 AI 菜单和 Gemini 图标。此工具通过修改本地 `Local State` 配置文件绕过区域检测。

## 使用方法

### 方式一：作为 Claude Code Skill 使用

1. 将本仓库克隆到 `~/.claude/skills/` 目录下：

```bash
# Windows
git clone https://github.com/<你的用户名>/chrome-gemini-unlock.git %USERPROFILE%\.claude\skills\chrome-gemini-unlock

# macOS
git clone https://github.com/<你的用户名>/chrome-gemini-unlock.git ~/.claude/skills/chrome-gemini-unlock
```

2. 在 Claude Code 中直接对话，例如：
   - "帮我解锁 Chrome Gemini"
   - "开启 Chrome AI 功能"
   - "解除 Gemini 区域限制"

Skill 会自动触发并引导你完成全部步骤。

### 方式二：直接运行脚本

需要 Node.js 环境（无需安装额外依赖）。

```bash
# 检测环境和当前配置
node scripts/unlock.js --check

# 强制关闭 Chrome
node scripts/unlock.js --kill

# 修改配置文件解锁 Gemini
node scripts/unlock.js --unlock
```

## 完整解锁步骤

### 第一阶段：前置准备

1. 打开 `chrome://settings/languages`，添加 **English (United States)** 并设为显示语言
2. 重启 Chrome

### 第二阶段：开启 Flags

1. 打开 `chrome://flags`，搜索 **Glic**
2. 将以下选项全部设为 **Enabled**：
   - `#glic`
   - `#glic-actor`
   - `#glic-unified-fre-screen`
3. 先不要点击 Relaunch，直接关闭浏览器

### 第三阶段：修改配置文件

1. 确保 Chrome 已完全关闭（可用 `--kill` 命令）
2. 运行 `node scripts/unlock.js --unlock` 修改 Local State 文件

### 第四阶段：验证

1. 连接美国节点 VPN
2. 打开 Chrome，访问 `chrome://settings/ai`
3. 确认 "AI Innovations" 菜单已出现

## 防反弹

如果 Gemini 图标出现后又消失，是 Google 账号云同步导致的：

1. 点击 Chrome 右上角头像 → 关闭同步功能
2. 重新运行 `--unlock`
3. 在 VPN 环境下打开 Chrome

## 配置文件路径

| 操作系统 | 路径 |
|---------|------|
| Windows | `%USERPROFILE%\AppData\Local\Google\Chrome\User Data\Local State` |
| macOS | `~/Library/Application Support/Google/Chrome/Local State` |

## 修改的字段

| 字段 | 原值 | 修改后 |
|------|------|--------|
| `variations_country` | 当前国家代码 | `"us"` |
| `variations_permanent_consistency_country` | 当前国家代码 | `"us"` |
| `is_glic_eligible` | `false` | `true` |

## 免责声明

本工具仅用于学习和研究目的。修改浏览器配置文件可能违反 Chrome 服务条款，请自行承担风险。
