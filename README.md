# GoogleAccountKeeper — Google 账号管家 🔐

## Goal and Philosophy

> 核心逻辑：**模拟真实用户行为，建立系统信任，严控环境变化。**

一个常驻 macOS 菜单栏的极简应用，帮你在 15 天的养号窗口期内，安全、有序地完成 Google Pro 账号的初始化。
每天打开它，一眼就知道：今天该做什么、不该做什么。

## What's GoogleAccountKeeper

- **菜单栏常驻**：不占 Dock，不抢窗口，随点随查
- **养号阶段引擎**：根据注册日期自动推算当前阶段（共 7 个阶段 / 15 天）
- **每日养号提示**：✅ 建议操作 + 🚫 禁忌操作 + 💎 黄金准则
- **风险等级可视化**：红/橙/黄/绿四色一目了然
- **里程碑追踪**：辅助邮箱、手机号、改密码等关键节点 Checklist
- **多账号管理**：同时养多个号，各自独立倒计时

## Why GoogleAccountKeeper

买了一批 Google Pro 账号，养号有固定的时间节奏和策略。
不想靠脑子记"今天是第几天、该做什么"——让程序来提醒。

## Requirements

- macOS 13+
- Node.js >= 18
- npm >= 8

## Installation

```bash
git clone <repo-url>
cd googleaccount
npm install
```

## Usage

```bash
# 启动应用（常驻菜单栏）
npm start
```

点击菜单栏的 🔐 图标即可打开管理面板。

### 快速上手

1. 点击右上角 **+** 添加账号
2. 输入 Gmail 邮箱 + 购买日期
3. 每天打开查看 **今日建议** 和 **注意事项**
4. 完成里程碑后勾选对应 Checkbox

## How It Works

### 养号七阶段

| 阶段 | 天数 | 风险等级 | 核心操作 |
|------|------|---------|---------|
| 🔴 刚注册 | 第 0-1 天 | 极高 | 仅保持登录 |
| 🟠 初步稳定 | 第 2-3 天 | 高 | 搜新闻、看 YouTube |
| 🟡 设备适应 | 第 4-5 天 | 中 | 增加设备、用 Docs |
| 🟡 添加辅助邮箱 | 第 6-8 天 | 中 | 绑定自己的邮箱 |
| 🟡 添加辅助手机 | 第 9-11 天 | 中 | 绑定手机号 |
| 🟢 清理原始信息 | 第 12-14 天 | 低 | 改密码、删旧信息 |
| ✅ 稳定期 | 第 15+ 天 | 安全 | 正常使用 |

### 技术栈

- **Electron** — macOS 菜单栏 Tray + Popover 窗口
- **Vanilla JS** — 零依赖渲染
- **JSON 持久化** — `~/Library/Application Support/GoogleAccountKeeper/accounts.json`

## More

- 养号策略参考：[飞书文档](https://my.feishu.cn/wiki/LdXiwkYN7ijeqOk9AMrcJatVnZf)
- Electron Tray API: [官方文档](https://www.electronjs.org/docs/latest/api/tray)

## License

MIT
