---
name: chrome-gemini-unlock
description: 解锁 Chrome 内置 Gemini AI 功能。当用户提到解锁 Gemini、Chrome AI、Glic 引擎、chrome flags、AI innovations、区域限制、地区检测、解锁 AI 菜单、开启 Gemini 侧边栏，或想要在非支持地区使用 Chrome 自带的 Gemini 功能时，必须使用此 skill。即使用户只是提到想让 Chrome 显示 Gemini 图标、想用 Chrome 内置 AI，也应触发此 skill。
---

# Chrome Gemini AI 解锁工具

帮助用户在非官方支持地区（如中国大陆）解锁 Chrome 内置的 Gemini AI 功能。

## 工作原理

Chrome 的 Glic 引擎会在启动和同步时检测用户所在地区。一旦检测到非支持地区，会将浏览器标记为"Ineligible"，隐藏整个"AI 创新"菜单和 Gemini 图标。此工具通过修改本地配置文件绕过区域检测。

## 操作流程

### 第一步：检测环境

1. 运行检测脚本确认操作系统和 Chrome 配置文件路径：
   ```bash
   node "<skill-dir>/scripts/unlock.js" --check
   ```

2. 根据输出确认：
   - 操作系统类型（Windows / macOS）
   - Local State 文件是否存在
   - 当前各字段的值

### 第二步：关闭 Chrome

1. 运行脚本检查 Chrome 是否正在运行：
   ```bash
   node "<skill-dir>/scripts/unlock.js" --check
   ```
   脚本会自动检测 Chrome 进程。

2. 如果 Chrome 正在运行，**必须先关闭**。可以：
   - 提示用户手动关闭 Chrome
   - 或使用脚本强制结束：
     ```bash
     node "<skill-dir>/scripts/unlock.js" --kill
     ```

3. 确认 Chrome 已完全关闭后才能继续。

### 第三步：修改配置文件

运行修改脚本：

```bash
node "<skill-dir>/scripts/unlock.js" --unlock
```

脚本会自动完成以下修改：

| 字段 | 修改前 | 修改后 |
|------|--------|--------|
| `variations_country` | 当前国家代码（如 "cn"） | `"us"` |
| `variations_permanent_consistency_country` | 当前国家代码（可能是数组） | `"us"` |
| `is_glic_eligible` | `false` 或 `true` | `true` |

脚本会输出修改前后的对比值，便于确认。

### 第四步：验证结果

修改完成后，提醒用户：

1. **连接美国节点的 VPN**（必须在打开 Chrome 之前）
2. **重新打开 Chrome**
3. 访问 `chrome://settings/ai`，确认"AI Innovations"菜单已出现
4. 找到 **Gemini in Chrome** 选项，勾选"在浏览器顶部显示 Gemini"

### 防反弹处理

如果 Gemini 图标出现后又消失，这是因为 Google 账号云同步（Sync）将服务器端的限制同步到了本地。解决方案：

1. 点击 Chrome 右上角头像
2. 找到"同步功能已开启" → 点击**关闭**
3. 关闭同步后，重新运行 `--unlock` 修改配置
4. 再次在 VPN 环境下打开 Chrome

## 脚本说明

所有脚本均为 Node.js 实现，**同时兼容 Windows 和 macOS**，无需额外安装依赖。

- `--check`：检测环境（OS、文件路径、当前配置值、Chrome 进程状态）
- `--kill`：强制结束所有 Chrome 进程
- `--unlock`：修改 Local State 配置文件

## 注意事项

- 修改配置文件前**必须关闭 Chrome**，否则修改会被覆盖
- 首次打开 Chrome 时**必须连接美国节点 VPN**，否则服务器会重置本地配置
- 如果已登录 Google 账号，建议关闭同步功能以防止配置被覆盖
- 此操作仅修改本地配置，不会影响 Chrome 账号数据或造成其他副作用
