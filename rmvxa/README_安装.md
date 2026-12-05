# 《仲夏之后 · 一个下午》RMVXA 安装说明

这是一个 8–10 分钟的可玩切面：俊采节当天 14:45–15:30，篮球场与艺体馆二选一，不能反悔。

## 你需要什么

- RPG Maker VX Ace（Steam 版或 standalone 版均可）。
- Windows 系统（字体使用「Microsoft YaHei」，Windows 自带）。
- 不需要任何额外插件、图片、音频或字体文件。画面全部由脚本用色块和文字绘制。

## 安装步骤

### 1. 新建一个空工程

打开 RPG Maker VX Ace → 文件 → 新建工程：

- 工程名：随便，例如 `KJ_Game`
- 位置：建议用全英文路径，例如 `D:\KJ_Game`；不要放在中文路径下（RMVXA 的 Ruby 1.9 对中文路径不稳定）
- 游戏标题：随便，之后不会用到

新建后先关闭编辑器。RMVXA 已经替你生成了合法的 `Game.rvproj2`、`Data\*.rvdata2`、`Audio` 等文件，**这些二进制文件必须由 RMVXA 生成，本仓库不提供、也不要手工替换**。

### 2. 复制数据

把本仓库 `rmvxa\Data\` 里的这两项复制进新工程的 `Data\`：

```text
Data\story.json
Data\KJ\            （整个文件夹）
```

复制后应该是：

```text
KJ_Game\Data\story.json
KJ_Game\Data\KJ\KJ_Json.rb
KJ_Game\Data\KJ\KJ_TextLayout.rb
...
KJ_Game\Data\KJ\KJ_Boot.rb
```

### 3. 粘贴启动脚本

重新打开工程 → 按 **F11** 打开脚本编辑器 → 在左侧列表最底部找到 `Main` → 右键 `Main` → **插入** → 在 `Main` 上方新建一个脚本，命名为 `KJ_Boot`。

用记事本打开 `KJ_Game\Data\KJ\KJ_Boot.rb`，全选、复制，粘贴进这个脚本的空编辑器里。保存工程。

> 不要在 RMVXA 里直接「打开」`.rb` 文件；它只认脚本编辑器里的文本。`KJ_Boot.rb` 的作用是 `load` 同目录下的其它 `.rb`，所以其它文件必须留在 `Data\KJ\`。

### 4. 运行

按 **F12**（或菜单「游戏 → 测试」）进入标题画面 → **新游戏**。

- 方向键移动，`C` / `Enter` / `Z` 交互、翻页、确认。
- 右上角是常驻时钟，红色是「被记录」的条数。
- 14:52 会自动进入选择；也可以在球场中央按 `C` 提前进入。
- 热点会消耗游戏内时间；如果 14:52 前你正要做的事会跨过这个时间，选择会先发生。
- 选择后没有存档点；标题画面的「继续」已被关闭。

## 文件职责

| 文件 | 职责 |
| --- | --- |
| `Data\story.json` | 全部文本、说话人、地点、时间窗。改文案只改这里 |
| `Data\KJ\KJ_Json.rb` | 不依赖 json 库的 JSON 解析器 |
| `Data\KJ\KJ_TextLayout.rb` | 22 字 × 3 行排版、行首禁则 |
| `Data\KJ\KJ_Story.rb` | 读 story.json，取节点文本/地点/说话人颜色 |
| `Data\KJ\KJ_Clock.rb` | 14:45–15:30 的分钟时钟 |
| `Data\KJ\KJ_TimeCost.rb` | 每个地点的步行耗时 |
| `Data\KJ\KJ_Record.rb` | 六类「被记录」条目 |
| `Data\KJ\KJ_ChoiceOnce.rb` | 一次性选择的通用小类（当前场景直接管理选择） |
| `Data\KJ\KJ_InnerVoice.rb` | 灰框独白的色值常量 |
| `Data\KJ\KJ_Route.rb` | 三条走法的常量与合法值 |
| `Data\KJ\KJ_Epilogue.rb` | 按记录数拼尾声 |
| `Data\KJ\KJ_Stage.rb` | 544×416 的程序化球场、人物、热点 |
| `Data\KJ\KJ_Windows.rb` | 时钟/消息/选择/确认/记录 cut-in/尾声窗口 |
| `Data\KJ\KJ_Scene.rb` | 主场景、时间推进、选择、三条走法、尾声跳转 |
| `Data\KJ\KJ_Boot.rb` | 载入以上文件、设字体、接管「新游戏」 |

## 改文案

只改 `Data\story.json` 的 `texts`。每个节点是数组，元素形如：

```json
{ "ch": "narration", "t": "旁白" }
{ "ch": "inner",     "t": "灰框独白" }
{ "ch": "dialogue",  "who": "陈小满", "t": "台词" }
```

- `narration` 白字，每页 3 行。
- `inner` 灰底灰字，每页 3 行；这是「括号心理活动」的替代通道。
- `dialogue` 名字条 + 台词，每页 2 行，给台词留气口。
- 每行 22 个全角字符；超过会自动分页。

## 常见问题

**报错 `cannot load such file -- Data/KJ/KJ_Json.rb`**
：`Data\KJ` 没有复制到工程里，或 `KJ_Boot` 不是插在 `Main` 上方。

**报错 `JSON parse error`**
：`Data\story.json` 不是 UTF-8，或复制时被改成了 GBK。用 VS Code 另存为「UTF-8 无 BOM」。

**标题画面没有「新游戏」**
：确认 `KJ_Boot` 已保存，并且工程重新打开过；脚本编辑器里的修改需要保存后才会生效。

**字显示成方块**
：系统没有 Microsoft YaHei。把 `KJ_Boot.rb` 里 `Font.default_name` 改成 `["SimHei", "VL Gothic"]` 再试。

**工程打不开 / 提示脚本错误**
：先删掉 `KJ_Boot` 这一段，确认工程本身能打开；再逐段粘贴。`.rvdata2` 不要用任何外部工具改写。

## 边界

- 本作只有一个下午、一次选择、三个结局；没有地图切换、没有战斗、没有道具、没有存档。
- 画面是程序绘制的示意舞台，不是像素地图；如果你要换成真正的 tileset 地图，只需替换 `KJ_Stage.rb` 的背景绘制，场景逻辑不用动。
- 标题画面的「继续」被主动关闭；这不是防作弊，只是让「不能反悔」在游戏内成立。外部复制存档仍然防不住，详见设计文档 C5。
