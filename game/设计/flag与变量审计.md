# flag 与变量的影响审计（beta.8.10）

## 一、怎么查的

`game/tools/_flagaudit.mjs`：把 `index.html` 的 `<script>` 放进 vm，遍历全部 153 个节点的
`set` / `fx` / `when` / `whenAny` / `nextWhen` / `onEnter` / `choices`，外加
`ROUTE_RULES`、`EVENTS`、`CHAPTER_VARIANTS`、`ROUTE_TITLES`，分别收集「写入点」和「读取点」。

两个坑（记下来，免得下次重踩）：

1. `set: { xxx: true }` 里是**裸名**，由 `MODEL.flag()` 统一加 `flag.` 前缀——审计脚本必须按 flag 统计，
   否则会把「只写不读」误报成一整屏。
2. `CHAPTER_VARIANTS` 是对象（章 → 规则数组），不是数组，`for...of` 会抛 `object is not iterable`。

## 二、结论

**37 个 flag，37 个有引用，0 个死标记**（修之前有 2 个：`gift_broA`、`gift_broB`）。

按「影响强度」分四类：

| 类别 | flag | 影响什么 |
|---|---|---|
| **决定结局** | `confessed_A/B/C/D/E`、`confessed`、`route`、`route_none` | `endingRoute` 取最后表白对象；`confessTargets` 数人数决定 01/02/05/06 |
| **决定分支与判定** | `parent_aware`、`skived_once`、`subject_sci`、`joined_basketball`、`ticket_kept`、`date_yes`、`promise_newyear`、`stayed_after_9`、`stayed_after_11`、`recorded_9` | 第 9/11 章的岔口、第 7 章是否赴约、07/08 的暴露判定、困难模式的第 9 章记录 |
| **只改一句正文（本轮新增）** | `met_A`、`teacher_checks_monitor`、`gave_flower`、`precommit_court`、`pavilion_seen`、`parent_meeting_1`、`joined_choir`、`joined_football`、`talked_wish`、`talked_yaoer`、`gift_broA`、`gift_broB`、`on_watch`、`rival_glance`、`three_body`、`she_waited`、`cold_shoulder`、`burned_out`、`kept_B/C/D/E`、`a_leaving`、`a_program_7`、`birthday_seen`、`seen_newyear`、`seen_stand`、`seat_B` | 在后面的节点多一句或换一句（`CALLBACKS` 表） |
| **纯记录** | — | 已经没有这一类了 |

## 三、本轮新增的机制：`CALLBACKS`

```js
const CALLBACKS = {
  c6_01: [
    { when: [["flag.skived_once", "==", true]], text: "陈小满：上次翻墙那事儿，我可没忘。" },
  ],
  ...
};
```

- 位置：`curLines()` 里 `base.concat(hard, cb)`，再拼 `run.extra`——即「正文 → 困难插句 → 标记回调 → 场景内选择回应」。
- 条件走 `MODEL.test()`，与节点条件同一套语法（`["broA", ">=", 4]` 这种计数器也能用）。
- **只改文本，不改数值**：标记仍然是"记账"，但账本会在后面某一页被翻出来。
- 现在覆盖 16 个节点 25 条（`c3_01`/`c4_05`/`c6_01`/`c8_01`/`c9_01`/`c9_02`/`c10_01`/`c10_03`/`c11_01`/`c11_04`/`c12_01`/`c12_02`/`c12_03`/`c13_02`）。

## 四、变量侧

| 变量 | 谁在读 | 结论 |
|---|---|---|
| `A.w` | `derived.aff`、`c6_05` 分流（w≥3）、`c8_04→c9_01b`（w<4）、`c12_01` 留言（w≥4）、`04_1` 判 `warmthMax≥6` | 到位 |
| `A.tr` | 只进 `derived.aff = w*7+tr*3` | **只通过公式生效**，没有独立门槛；这是设计如此 |
| `A.t` | `canConfess`、第 7 章篇名（t≥6） | 到位 |
| `B/C/D/E.w/tr` | 各自 `derived.affX`、`canConfessX`、分流 | 到位 |
| `B/C/D/E.t` | 各自 `canConfessX`（t≤7 才能表白） | 到位（静态扫描看不出来，是动态读的） |
| `sus` | 难度门槛、07/08 判定、三个章名变体、岔口 `c11_01b` | 到位 |
| `reb` | 08 判定、章名变体 | 到位 |
| `par` | 家长门、章名变体、`parent_called` 事件 | 到位 |
| `tea` | 只有 `c11_02` 的选项和数值本身 | **弱**：只影响一个选项的加成，没有门槛 |
| `fat` | 困难/梦魇的选项锁（`lockFat`）、`burnout` 事件 | 到位 |
| `sc` | 只有少数选项加减 | **弱**：不影响任何判定 |
| `conf`/`choices` | 结局、总结页 | 到位 |
| `jeal` | 三个嫉妒事件、两个章名变体 | 到位 |
| `broA`/`broB` | 站台与兄弟对话（`CALLBACKS`） | 到位（只影响文本） |
| `warmthMax` | `04_1` vs `04_2` | 到位（只跟主线） |

## 五、仍然"影响很轻"的，明确记下

1. `tea`（老师好感）只在 `c11_02` 一处参与加减，没有门槛——建议二期让它决定"何静是否替你说话"。
2. `sc`（成绩）不进任何判定——目前只是氛围值。要它有用，得和 `04_1` 或第 13 章志愿挂钩。
3. 兄弟好感只影响两句话，不影响任何分支——按设定他们是"背景里的关系"，保持即可。
4. `seat_B`、`seen_stand`、`a_program_7` 这类只在一处回调用到，属于"细节记忆"，不建议再加重。

## 六、验收

- `a-line` 251/251、`ui` 55/55、`story` 10/10。
- 新增断言：`CALLBACKS` 覆盖 ≥8 节点；`skived_once` / `ticket_kept` / `broA≥4` 分别让对应节点出现那半句；回调接在正文后、`extra` 前。
- 文件 479,655 字节、无 U+FFFD。
```