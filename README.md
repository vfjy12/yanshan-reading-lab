# 砚山三模式漫游

Obsidian 插件，支持电脑和 iPad。按地区、年份、试卷与模块浏览本地题目，切换精读、蒙题和考试，关联老师技巧、词典与听复习。

## 第十二版 · 0.5.18

- 卷子精读中轻点选项直接判题，多选题选满后判题。长按归类、画叉排除、圈选收词。考试仍需交卷。
- 个人思路和蒙题思路分栏记录，支持文字和手写。
- 蒙题和考试中双击切换智能笔与涂鸦笔，三击进入荧光笔，再双击回到之前的笔。
- 从侧栏进入文章圈读、资料馆、技巧书架、历史、词典和听复习。

通过 BRAT 检查更新，或下载下方 ZIP。手动升级只替换 main.js、manifest.json 和 styles.css，保留 data.json 和笔记。iPad 尚未真机验证。

## BRAT 安装与更新

在 Obsidian 启用 BRAT，打开其设置，选择 Add beta plugin，粘贴仓库地址并选择最新版。安装后在第三方插件中启用「砚山三模式漫游」。需要自动更新时，在 BRAT 中开启启动时检查更新。

    https://github.com/vfjy12/yanshan-reading-lab

0.5.10 起，发行版 main.js 已内嵌页面、词典和索引。BRAT 安装只需发行版的 main.js、manifest.json 和 styles.css。请勿混用源码目录的 main.js 和发行版文件。

## 手动安装

1. 从 [Releases](https://github.com/vfjy12/yanshan-reading-lab/releases/latest) 下载插件 ZIP 并解压。
2. 将整个 `yanshan-reading-lab` 文件夹放进目标库的 `.obsidian/plugins/`。升级时保留本地 data.json 和笔记。
3. 在 Obsidian 的第三方插件中启用「砚山三模式漫游」，在命令面板选择「打开砚山三模式漫游」。

iPad 可从电脑同步上述完整文件夹。请确认发行版的三个插件文件已同步。横屏宽度充足时题目和方法并排，窄屏从底部切换。点按题图放大，点按高亮可取消标注。语音依赖设备中文语音支持。

## 笔记结构

- `题库/地区/年份/` 下每题一份 Markdown。用 paper_id 分卷，question_id 或 id 标识题目，同题号只显示一次。增删后在选卷页刷新。
- `题库图片/题目图/`、`题库图片/公式图/` 保存本地图片。
- `技巧/老师名/题型.md` 中一级标题分章，减号列表提供可选项，问号加空格提供手填项。
- `考公词典/` 按文件夹分类，`理论体系/` 存放学科知识和关联。

### 最小示例

将下列内容保存为 `题库/练习/练习01.md` 后打开插件。

```markdown
---
id: local-demo-01
paper_id: local-demo
paper_title: 自建练习
question_type: 数学运算
question_no: 1
module: 数量关系
answer: B
---

## 题干
两本笔记本各 8 元。
## 问题
一共需要多少钱？
## 选项A
8 元
## 选项B
16 元
## 选项C
24 元
## 选项D
32 元
## 解析
单价乘以数量，八乘二等于十六。
```

## 数据与兼容性

仓库不含个人题库、词典内容、学习记录和备份。插件按需读写当前库的 Markdown。章节编辑可直接写入，做题记录通过保存预览确认写入。首次使用建议备份笔记。iPad 布局经过触控模拟测试，尚未在真机验证。

本地运行源码时需保留完整目录。执行 node build.cjs 生成 dist 目录的 BRAT 安装文件。保留 KaTeX、Marked 和 Lucide 的第三方许可声明。
