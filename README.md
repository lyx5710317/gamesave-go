<div align="center">

<img src="cmd/opensave-app/build/appicon.png" alt="GameSave Go 白底黑云图标" width="84" />

# GameSave Go

**Windows 游戏存档管理工具**

自动备份游戏存档，按时间找回进度。可以恢复整份存档，也可以只取回一个文件。

[下载 Windows 安装版](https://github.com/lyx5710317/gamesave-go/releases/latest/download/GameSaveGo.Setup.exe) · [下载便携版](https://github.com/lyx5710317/gamesave-go/releases/latest/download/GameSaveGo.exe) · [校验文件](https://github.com/lyx5710317/gamesave-go/releases/latest) · [更新记录](cmd/opensave-app/CHANGELOG.zh-CN.md)

</div>

[![GameSave Go 1.3.1 暗色主题下的游戏库，封面视图用两行展示 14 款游戏](docs/screenshots/v1.3.1/library-covers.png)](docs/screenshots/v1.3.1/library-covers.png)

**封面视图**适合按画面找游戏。把鼠标停在封面上，或用 Tab 键选中它，就能看到游戏名、快照数和最近一次本地备份时间。

<sub>截图来自 Windows 桌面版 1.3.1 的界面。游戏封面取自本地缓存，设备名、路径和备份记录使用示例数据。点击图片可查看大图。</sub>

## 游戏库与备份管理

GameSave Go 基于开源项目 [OpenSave](https://github.com/Liquid-co/OpenSave) 开发。本机备份与恢复可离线使用，无需注册 GameSave Go 账户。使用第三方云盘时，需要对应服务的账户。

| [游戏库 · 明亮网格](docs/screenshots/v1.3.1/library-grid.png) | [游戏详情 · 本地快照](docs/screenshots/v1.3.1/snapshots.png) |
| --- | --- |
| [![明亮主题的网格卡片显示每款游戏的分支、快照数和最近备份时间](docs/screenshots/v1.3.1/library-grid.png)](docs/screenshots/v1.3.1/library-grid.png) | [![博德之门 3 的本地快照按天分组，显示手动备注、自动标记、浏览文件和恢复按钮](docs/screenshots/v1.3.1/snapshots.png)](docs/screenshots/v1.3.1/snapshots.png) |
| **网格**是默认视图。切换到封面时，搜索、排序和多选状态都会保留。 | 给关键进度写个备注，例如“进入幽暗地域前”。恢复前可先浏览快照里的文件。 |

| [云备份 · 云服务设置](docs/screenshots/v1.3.1/cloud.png) | [活动记录 · 本地快照](docs/screenshots/v1.3.1/activity.png) |
| --- | --- |
| [![云服务设置提供坚果云、Google Drive、本地文件夹、其他 WebDAV 和 HTTP Webhook](docs/screenshots/v1.3.1/cloud.png)](docs/screenshots/v1.3.1/cloud.png) | [![活动记录按时间列出手动和自动快照，可切换查看云端上传、设备同步和系统日志](docs/screenshots/v1.3.1/activity.png)](docs/screenshots/v1.3.1/activity.png) |
| 选择自己的备份目标。开启云备份后，程序会尝试自动上传新快照。 | 卡片上的时间只代表本地备份。要确认上传或同步结果，请看对应的活动记录。 |

### 第一次备份

1. **添加游戏。** 打开“我的游戏 → 添加游戏 → 自动扫描”，核对扫描结果。也可以直接选择一个存档文件或文件夹。游戏有多个存档位置时，在游戏详情中补充其他目录和排除规则。
2. **留一个恢复点。** 打开游戏的“本地快照”，填写可选备注，点击“创建快照”。程序也会监测已跟踪的存档变化，自动创建快照。想分别保留两条游玩路线，可以在“存档分支”中新建分支。
3. **恢复进度。** 先关闭游戏，选中目标快照，点击“浏览文件”核对内容。可以只恢复一个文件，也可以恢复整个快照。恢复整个空快照会清空对应目录，请仔细确认。

替换当前存档前，程序会创建并验证安全快照。验证失败时会停止恢复。请避免让游戏或其他同步软件在恢复期间写入同一目录。

### 在另一台电脑上继续玩

- **从云端取回。** 打开“云备份 → 云端游戏库”，选择游戏，再点击“验证”或“恢复”。验证会下载快照并消耗流量，不会改写本地存档。游戏详情中的“本地快照”只列出本机已有的版本。
- **两台设备直接同步。** 在首页点击“在线设备”，或打开“设置 → 设备同步”。同一局域网可自动发现设备，也可按 IP 添加。跨网络可用房间码和中继。配对后请核对两端的存档路径，先按[两台设备连接与存档同步教程](docs/DEVICE_SYNC_GUIDE.md)用测试文件验证。
- **两边都改过存档。** 遇到冲突时，可以保留本机版本、使用对方版本，或选择“两个版本都保留”。设备同步失败后，可在“活动记录 → 设备同步”按游戏重试。

### 日常管理

- **切换外观**　点击标题栏的太阳或月亮，或打开“设置 → 外观”。默认使用暗色主题，主题和游戏库视图都会保存在本机。
- **查看记录**　“活动记录”可分别查看目前保留的本地快照、本次运行的云端上传和设备同步记录，以及系统日志。
- **清理快照**　打开“设置 → 存档管理”先预览范围，核对即将移除的快照和非当前冲突分支数量。默认沿用每款游戏的保留上限，需要统一限额时再勾选覆盖。
- **查找修改器**　在游戏详情右上角打开“更多操作”。程序会根据 Steam 应用编号、名称资料或 Steam 官网的唯一匹配结果识别英文名，然后在系统浏览器打开 FLiNG 搜索。无法识别时，可输入英文名或补充 Steam 应用编号。

## 选择云备份目标

打开“云备份 → 云服务设置”，选择目标并填写配置，勾选“启用云备份，并自动镜像新快照”，再点击“保存设置”。关闭开关会停用浏览、上传和恢复，已有配置和备份仍会保留。“备份概览”中的“测试连接”只检查能否读取清单。

| 目标 | 当前能力与限制 |
| --- | --- |
| **坚果云（推荐）** | 通过官方 WebDAV 上传、浏览、验证和恢复快照。每台设备需要单独配置应用密码。 |
| **Google Drive** | 可授权后用作备份目标。Google Drive 允许同名文件，恢复前请核对所选版本。 |
| **本地文件夹** | 可使用本机目录或已挂载的 NAS 目录。请确认目标盘可用、有写入权限且空间足够。 |
| **其他 WebDAV** | 高级选项。不同服务端对防止覆盖写入的支持程度不同。 |
| **HTTP Webhook** | 向指定地址上传快照。此入口不提供通用的云端浏览、恢复或防覆盖保证。 |

百度网盘、OneDrive 和 Dropbox 暂未开放新配置入口，原有实现和已保存配置仍保留。

> **1.3.1 升级提醒**　保存新的 WebDAV 或 Webhook 地址时，程序会清除旧地址的自定义请求头。如果新地址也需要请求头，请重新填写。

### 使用坚果云

在“云服务设置”中选择坚果云，填写**坚果云注册邮箱**和在“第三方应用管理”中单独生成的**第三方应用密码**。请勿填写登录密码。程序会自动填入 `https://dav.jianguoyun.com/dav/`，并在远端使用独立的 `GameSaveGo/` 目录。已有快照可从游戏详情手动上传。

Windows 版将应用密码保存在当前用户的 Windows 凭据管理器中，设置页只显示“已配置”。程序默认按 **500 MB 单文件上限**预检上传。如果目录一次返回 **750 项**或分页状态不明，程序会停止使用可能不完整的清单。详见[坚果云设计与发布门槛](docs/JIANGUOYUN_PROVIDER.md)。

### 云备份和设备同步的区别

云备份用于保存和取回快照。只读验证会检查下载的 ZIP 和清单大小，本机已有同名快照时还会比较文件内容。验证通过不代表两台设备的存档历史一致。当前未开放基于远端 `vault.json` 的多设备写入和冲突处理。两台电脑即使指向同一云目录，也不会自动合并各自的进度。

设备同步需要先配对。跨互联网使用中继时，连接加密只覆盖到中继，**中继运营者可能读取传输内容**。请仅使用可信的中继。

## 下载、校验与从源码构建

从 [GameSave Go 最新正式版](https://github.com/lyx5710317/gamesave-go/releases/latest) 下载 `GameSaveGo.Setup.exe`（Windows 安装包）或 `GameSaveGo.exe`（便携版），并用同页的 `SHA256SUMS` 核对文件。

由于个人开源项目暂未购买商业代码签名证书，**Windows 可能出现 SmartScreen 提示**。安装包未经过 Authenticode 签名。如果设备策略阻止运行，请勿关闭安全防护强行安装。本次发布提供每个安装文件的 `SHA256SUMS` 和 GitHub Artifact Attestations。散列用于核对文件，来源证明用于核对构建仓库和提交。两者都不能替代 Windows 代码签名，也不能保证软件没有漏洞。

Windows 源码构建使用 Go **1.26.12**、Node.js **22.12 或更新版本**和 Wails **2.12.0**。在仓库根目录运行以下命令。

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@v2.12.0
$env:Path += ";$(go env GOPATH)\bin"
Set-Location cmd/opensave-app/frontend
npm ci
Set-Location ..
wails build
```

开发构建输出位于 `cmd/opensave-app/build/bin/GameSaveGo.exe`，仅供本地测试。需要制作本地 NSIS 测试安装器时还要安装 NSIS，再运行 `wails build -nsis`。

下载后，可运行以下命令核验安装包来源，并将输出的散列与同一发布页中的 `SHA256SUMS` 对照。

```powershell
Get-FileHash -Algorithm SHA256 '.\GameSaveGo.Setup.exe'
gh attestation verify '.\GameSaveGo.Setup.exe' -R lyx5710317/gamesave-go
```

## 数据、隐私与兼容性

- 默认数据目录是当前用户的 `~/.opensave/`，在 Windows 通常位于 `%USERPROFILE%\.opensave\`。其中的 `opensave.db` 保存游戏与设置，快照和安全备份位于配置的存储目录。可在“设置 → 存档管理”查看或调整。迁移自旧版 OpenSave 的内部目录、数据库、协议和命令行名称继续保留，以免破坏已有数据和设备配对。
- GameSave Go 不提供自己的存档账户或托管存档服务器。启用云备份后，快照会传到你选定的目标；设备间同步也会传输存档内容。不要把测试凭据、真实存档或云服务密钥提交到仓库或问题报告中。
- Windows 桌面版的语言可在“设置 → 常规”选择简体中文或英语。安装器的语言在安装时单独选择。
- 继承的命令行程序名为 `opensave`。其旧版 `opensave update` 命令仍面向上游 OpenSave，**不要用它更新 GameSave Go**。仓库中的旧版网页文档也不是 GameSave Go 的官方下载站。

## 开发与文档

提交代码前，请先阅读 [AGENTS.md](AGENTS.md)、[产品规格](SPEC_V2.md)与[任务表](TASKS.md)。在仓库根目录开始本地验证。

```powershell
go test ./...
Set-Location cmd/opensave-app/frontend
npm test
npm run build
Set-Location ..
wails build
```

进一步了解[云端归档安全](docs/CLOUD_ARCHIVE_SAFETY.md)、[坚果云 WebDAV](docs/JIANGUOYUN_PROVIDER.md)、[远端 Vault 身份设计](docs/VAULT_IDENTITY_V2.md)、[发布准备](docs/RELEASE_V1_1.md)。

项目采用 [MIT 许可证](LICENSE)，保留原 OpenSave 作者、Go 重写及后续贡献者的版权信息。第三方说明见 [NOTICE.md](NOTICE.md)。
