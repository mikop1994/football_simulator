# 2026 世界杯名单与游戏能力数据

名单核对日期：2026-12-01；位置规则核对日期：2026-12-02。所有文件供本地离线游戏使用。

## 正式参赛名单

- 来源：[FIFA 官方最终名单 PDF](https://fdp.fifa.org/assetspublic/ce281/pdf/SquadLists-English.pdf)。
- 本地源文件缓存：`fifa-squads-2026.pdf`，48 页，文件标注版本为 2026-07-19 22:34 UTC / Version 1。此缓存不随 Git 仓库分发，需要重新导入名单时运行下载脚本取得。
- 48 支球队，每队 26 人，共 1,248 人。姓名、号码、出生日期、俱乐部及官方大类位置逐行导入。保留正式名单中的门将人数，不自行按“每队恰好三名门将”改名单。
- 球员 ID 为本次赛事国家代码 + 球衣号码；`CUR` 沿用原游戏的库拉索内部代码，FIFA PDF 中写作 `CUW`。
- `sourcePage` 可定位到对应 PDF 页。`officialName` 保留正式名单姓名，界面优先保留可明确对应的原有中文名，新增球员使用拉丁字母姓名，避免错误音译。

## 能力和多位置

- 基础数据：[FC26 DataHub / players.csv](https://github.com/ismailoksuz/EAFC26-DataHub/blob/main/data/players.csv)，该项目注明来源为 [FC 26 Player Data](https://www.kaggle.com/datasets/rovnez/fc-26-fifa-26-player-data)。本地压缩缓存：`fc26-reference.csv.gz`，按需下载，不随 Git 仓库分发。
- 这是 **2025-09-19 的 FC26 基础快照**，不是 2026 世界杯实时能力，也不是 FIFA 官方球员评分。匹配时先按国籍和出生日期，再按明确姓名匹配；对应关系保存在 `roster-audit.json` 和 `fc26Id`。
- 具体匹配结果保存在 `roster-audit.json`。生日相同仍须通过姓名校验，同一队不得重复使用同一基础数据身份；拼写顺序、变音字母及少量已确认的转写差异单独处理。全量比对原先 942 条 FC26 对应关系后，排除四处错配，当前保留 938 条。生日不一致时，姓名必须完整对应，且不能存在超过两年的年龄差；已知错误对应关系另外显式拒绝。
- 四处更正为 Alex Sandro／Alexsandro Ribeiro、韩国两名 Kim Tae Hyeon、Bara Sapoko Ndiaye／Papa Alioune Ndiaye、Emiliano Martínez／Enzo Martínez。名单身份仍以 FIFA 为准；这四人的已有游戏能力数值保留为明确标注的游戏估计，不再归因于另一名球员的 FC26 数据。`player-overrides.json` 中保存更正后的名字、位置和估计属性，避免后续重建再次错配。
- [逐人现实位置核对](position-reviews.json)记录 23 人的生日、位置与一手来源，包含基米希等已有位置的确认，以及中卫、边后卫、翼卫、后腰和前锋等职责的补充。职责到代码的映射由本游戏制定；`+reality-reviewed` 和 `positionReview` 标记与 FC26 原始字段区分。筛选按所有自然位置覆盖的职能归类，不只看 FIFA 名册中的单一主职能。
- 为支持宽版 4-2-3-1 等阵型，本游戏额外允许同侧边锋打边前卫（LW→LM、RW→RM），共补充 87 名球员的 111 个位置。该规则来自对边路职责的游戏适配判断，**不是声称 FC26 逐人原始字段都列有新增位置**；在 `positionsSource` 后附 `+wide-role`，并用 `positionExtensions` 逐人记录。原始 FC26 字段仍可通过 `fc26Id` 查询缓存，未匹配者继续标注为游戏估计。不自动反向添加 LM→LW／RM→RW，不添加对侧位置或 CAM，也不把边锋和边后卫合并。
- [EA FC26 官方玩法说明](https://www.ea.com/games/ea-sports-fc/fc-26/news/pitch-notes-fc26-gameplay-deep-dive)说明 FC26 扩展球员位置与角色的灵活性；[FIFA 边路训练方案](https://www.fifatrainingcentre.com/media/native/test/FIFA_Session_Plan_Boothroyd3.pdf)列出 4-2-3-1 的两名边前卫、单前腰和单中锋。游戏明确采用这一宽版，避免把两个边路位置误标为 CAM。
- 世界杯表现调整参考 [FIFA 2026 世界杯个人奖项](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/award-winners)：Rodri 94、Mbappé 94、Messi 92、Unai Simón 90、Pau Cubarsí 88。这些分值由本游戏制定，并非来源网站给出的能力值。
- 未覆盖球员采用 `player-overrides.json` 中可编辑的游戏估计，按常见位置、球队角色及实力层级配置。**这些精细位置和分数不宣称为逐人核验的世界杯历史事实**；应与官方名单身份数据分开看待。未手动调整的少量门将以国家队出场次数、俱乐部所在联赛作保守估计。`ratingSource` / `positionsSource` 标明基础数据、表现调整或估计。
- 手工配置的生成脚本为 `scripts/calibrate_players.py`。后续人工校正可直接编辑 `player-overrides.json`，再运行名单导入脚本；不要重新运行校准脚本覆盖人工修改。
- 所有五项能力和总评分以同一适配系数计算：可踢位置 ×1；未列出但属于任一自然位置同一职能（后卫／中场／前锋）的客串 ×0.9；跨职能 ×0.7；门将与其他职能互串 ×0.4。翼卫归后卫，边前卫归中场，边锋归前锋。内部保留精确计算结果，界面最多显示一位小数；恢复到适配位置时恢复原能力，不重复折扣。
- 位置补全规则位于 `scripts/position_rules.py`，名单导入时自动执行。十种阵型均显式定义位置代码，新增 4-3-1-2、4-3-2-1、5-4-1；其中 4-3-1-2 的三 CM／单 CAM，以及 4-3-2-1 的窄型三中场与双支援点参考 [EA 阵型说明](https://www.easports.com/fifa/ultimate-team/tips-and-tricks/formations-guide)。站位坐标为本游戏的示意布局，不宣称是唯一有效变体。

## 本地重建与校验

首次重建前运行 `python scripts/fetch_sources.py` 下载上述两个缓存；下载脚本用 SHA256 校验当前游戏使用的源文件版本，上游文件改变时会停止并提示核对。已有缓存可运行 `python scripts/fetch_sources.py --check` 离线校验。

然后运行 `python scripts/import_rosters.py`，需要 PyMuPDF。导入脚本使用本地 PDF、压缩基础快照、`team-metadata.json` 和人工配置，离线生成：

- `rosters-2026.json`：完整可读数据。
- `../js/rosters.js`：直接打开 HTML 即可加载的游戏数据，不依赖网络请求。
- `roster-audit.json`：匹配审计信息。

分组沿用原项目。`team-metadata.json` 中的旧名单只用于恢复中文显示名；不会作为参赛资格依据。
