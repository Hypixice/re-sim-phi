# re-sim-phi · Phigros 谱面播放核心

把原本寄生在 TurboWarp/Scratch 里的 Phigros 谱面播放引擎，重做成直接跑在浏览器里的核心：
打开页面 → 选择/拖入谱面 → 直接开打。只负责**解析、渲染、判定、播放**，不含任何前端 UI 层。

> 本仓库是 [sim-phi](https://github.com/sim-phi)（`sim-phi-vite`）与 [@sim-phi/extends](https://github.com/sim-phi/extends)
> 的重写版核心，GPL-3.0-only。宿主界面（章节 / 选曲 / 存档 / 结算等）已拆分到独立项目，不在此处。

## 目录结构

```
re-sim-phi/
├─ engine/                    核心引擎：TypeScript + Vite
│  ├─ src/index.ts            主渲染循环、判定（约 5.9k 行）
│  ├─ src/core.ts             谱面模型、floor 积分、判定线
│  ├─ src/rpcBridge.ts        宿主桥：postMessage 命名空间 twphigros
│  ├─ src/utils/              chart 解析、reader（pez/zip/rar）、gif 录制、noisefx 等
│  ├─ src/shaders/            位移贴图 / 噪域等 WebGL 着色器
│  ├─ public/index.html       引擎自带的最小页面（独立运行用）
│  ├─ tests/                  契约测试（reader-route / judgement / capture-flick 等）
│  └─ scripts/                stamp / build / meta 等构建脚本
├─ chart-converter/           谱面转换器（包名 @sim-phi/extends）
│  └─ src/pec/                RPE / PGS（官谱）/ PEC / RPE-Next → 统一 JSON
├─ scripts/serve.mjs          本地静态服务器
├─ scripts/test.mjs           契约测试入口（跨 Node 版本安全的 glob）
├─ scripts/check-case.mjs     import 路径大小写检查（Linux CI 用）
└─ docs/MIGRATION.md          从 TurboWarp 解耦的清单与步骤
```

## 快速开始

```powershell
# 首次安装（两个子包分别装；engine 通过 file: 依赖链接 chart-converter）
npm run install:all

# 构建：转换器 → 引擎
npm run build

# 本地预览（引擎自带页面）
npm run serve      # http://127.0.0.1:5188/index.html

# 契约测试
npm test
```

依赖关系：`engine` 的 `node_modules/@sim-phi/extends` 指向 `../chart-converter`，
所以**改完转换器必须重建它**，否则引擎里拿到的还是旧的 `dist/index.js`。

## 宿主接口

引擎不依赖任何宿主 DOM，两者只通过 `iframe` + `postMessage` 通信：

- 命名空间 `twphigros`，消息分 `request` / `response` / `event` 三类；
- 用 `?embedded=1` 以嵌入模式启动；检测不到父窗口 RPC 时自动降级为独立运行；
- 宿主可下发谱面文件、材质包、开局参数（`PlayOptions`），引擎回传进度事件与结算数据。

换一套前端界面不需要改引擎一行代码。

## 当前状态

- ✅ 与 Scratch **零耦合**：`src` 全量 grep `Scratch.` / `runtime.` 0 命中，宿主通信仅集中在 `rpcBridge.ts`
- ✅ 谱面格式：RPE（`.rpe` / zip）、PEC、官方 PGS 谱面，以及 RPE-Next
- ✅ 渲染特效：位移贴图、噪域（Noise Area，移植自 Phira 实现）、扫描线背景、逐帧录像 / GIF
- ✅ 判定与线速语义对齐 Phira（phire / prpr）行为，契约测试覆盖判定、多指、Flick、音频宿主
- ⏳ 待做：移动端性能档位、噪域在真机的自适应调档标定

## 上游与许可

- 引擎衍生自 **sim-phi**（`sim-phi-vite`，作者 lchzh3473），转换器衍生自 **@sim-phi/extends**；
- 两者均为 **GPL-3.0-only**，本仓库的修改同样是 GPL-3.0-only：分发时必须保留 `LICENSE.txt`、注明来源与修改；
- 判定与线速语义参照 **phire / prpr**（Phira 相关开源实现）核对，仅作行为对照，未复制其代码；
- 不内置任何 Phigros 官方曲目 / 曲绘 / 皮肤素材，谱面与资源由用户自行提供。
