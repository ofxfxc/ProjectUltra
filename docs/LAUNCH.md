# 给一款作品准备发行材料

先把同一套代码可能产生的三个产品拆开。引擎开发者要核实可以开源和登记的程序。编辑器发行者还要说明能不能运行脚本、试玩游戏和上传用户内容。成品游戏另有名称、发行地区、作品授权、运营与分级。分别保存记录，将来核查某一次发布才不会拿错版本。

![发行准备页上选择了开源引擎、中国大陆、美国、公开源码与生成式 AI](images/launch-guide.png)

## 第一次使用

要给引擎、编辑器或游戏申请品牌保护，可先读[商标申请手册](TRADEMARKS.md)，按产品和市场决定查哪一类。

单独使用时[下载发行准备页](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Planner.html)。下载[空白工具包](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools.zip)后，先完整解压，打开 `index.html` 并点「新建清单」。也可以直接打开 `Planner.html`。只带空白工具的 ZIP 可用 `npm run tools:pack` 单独生成，不需要提供任何申报资料。

在包含 `tools/launch-guide.mjs` 的源码根目录用 Node.js 22.18 或更高版本构建。已有成品网页可直接跳到下一步。

```sh
npm ci
npm run launch:guide
```

打开 `dist/launch-guide.html`。它是独立的简体中文工作页，可在本机离线使用，点外部依据时才需联网。默认组合只作示例，按实际情况删改。

1. 选择开源引擎、创作工具、网页游戏或桌面游戏。写拟用名称和版本，选择权利状态。还没整理合同时选「尚未核清」。
2. 勾选实际发行地区、渠道和功能。需要区分地区的版本，请各自建一份。附带试玩的工具要勾选「附带可玩内容」。点击「查看办理清单」。
3. 在左侧搜索「软著」「商标」「出版」「AI」「分级」等关键词。右侧给出核对材料及官方入口。给需要主管部门、平台或律师答复的事项标「需咨询」，备注只填内部材料索引或待问问题。
4. 「费用试算」可按需添加项目。「联系提纲」可下载中英文草稿，内含待填项。先确认拟提供的信息与保密范围，核对对方机构和授权资格。
5. 「保存进度」下载 `plan.json`。下次在同一版工具点击「打开记录」。变更名称、产品版本或范围前另存一份。页面没有云同步，关闭后未下载的内容会丢失。

点击「打印清单」保存 PDF。打印包含全部事项和内部记录，即使界面已筛选。点「下载工作包」可取得 JSON、办理清单、费用、官方入口和中英文询问草稿。**只在内部保管整个 ZIP**。外部草稿不会附带内部索引、进度或预算。草稿中的产品定位与功能仍可能保密，使用前请改成准许公开的内容。

本页只根据用户选择整理材料，不检查合同原件，不收集身份或支付信息，不申请注册，也不会替用户联系任何机构。每一条「材料已备」仅代表作者自己的选择。既有的许可、发表记录、AI 辅助程度和实际经营主体都要另行核对。

## 给同伴准备一份可直接填写的空表

先在准备页填写可以分享的名称、版本和发行范围。权利状态保持待核实。生成清单后先点「保存进度」，保留这一份没有进度、备注和预算的 `plan.json`。在源码目录运行以下命令。

```sh
npm run launch:guide -- --template=plan.json --out=dist/overseas
```

把 `dist/overseas/launch-template.html` 发给需要核对这一范围的同事。打开后直接显示清单，允许另存进度或修改范围。每次重新打开模板都从零开始，继续上一次工作要用「打开记录」选自己另存的 JSON。工具会拒绝含有费用、内部进度或权利结论的模板，也会拒绝录入额外字段。产品名和版本会出现在模板中，交付前仍要检查这两项是否可以分享。

## 先去哪个入口

| 要办的事 | 第一步 | 带什么 |
| --- | --- | --- |
| 大陆软件著作权登记 | [中国版权保护中心](https://www.ccopyright.com.cn/index.php?optionid=1079)实名认证，核实[所需材料](https://www.ccopyright.com.cn/index.php?optionid=1080) | 申请人身份证明、权属证明、真实版本和发表信息、源程序和文档核对稿 |
| 原创剧本、图像等 | [作品登记指南](https://www.ccopyright.com.cn/index.php?optionid=1031) | 原文件、创作过程和署名，涉及合作、委托或改编的合同 |
| 大陆品牌 | 先查[近似商标](https://sbj.cnipa.gov.cn/trademark-query)，再读[主体要求](https://sbj.cnipa.gov.cn/cjwt/2026/1228/2000000072.html)和[网上申请](https://sbj.cnipa.gov.cn/trademark-apply) | 商标图样、申请人及资格证明、商品服务清单。境内自然人常见个体工商户路径要备营业执照与身份证明 |
| 大陆游戏出版 | 从[国产公示](https://www.nppa.gov.cn/bsfw/jggs/yxspjg/gcwlyxspxx/)或[进口公示](https://www.nppa.gov.cn/bsfw/jggs/yxspjg/jkwlyxspxx/)找到出版单位全名，查[网络出版许可证](https://www.nppa.gov.cn/bsfw/cyjghcpcx/wlcb/index.html) | 产品单、实际载体、简体中文名、权属关系和运营方案。另核对运营方 [ICP 证](https://dxzhgl.miit.gov.cn/) |
| 美国登记 | [美国版权局](https://www.copyright.gov/registration/)和 [Circular 61](https://www.copyright.gov/circs/circ61.pdf) | 程序交存范围、实际人类创作、此前版本及排除材料、权利与发表依据 |
| 美国商标 | 先查 [USPTO](https://www.uspto.gov/trademarks/search)，核实[律师代理](https://www.uspto.gov/trademarks/basics/do-i-need-attorney) | 申请基础、商品服务、符合要求的证据，境外住所申请人需符合美国律师代理规则 |
| 多地商标 | [WIPO 检索](https://www.wipo.int/en/web/global-brand-database)，比较直接申请和[马德里体系](https://www.wipo.int/en/web/madrid-system/how_to/file/index) | 目标国家或地区、当地译名图样和有效的基础申请或注册（走马德里时） |

**大陆发行的顺序。** 找有网络游戏出版范围的单位确认类别与受理条件。依据[国产申请指南](https://www.nppa.gov.cn/bsfw/xksx/cbfxl/wlcbfwspsx/202210/t20221013_600725.html)或[境外授权申请指南](https://www.nppa.gov.cn/bsfw/xksx/cbfxl/wlcbfwspsx/202210/t20221013_600723.html)确定提供何种权利证明、合同登记及出版运营材料。由申报单位报所在地省级出版管理部门，审核同意后报国家新闻出版署。网页游戏和网络下载的单机游戏都出现在申报说明中。还需核实实名防沉迷、备案与渠道要求。公示中的历史合作记录无法证明当前资质、接单意愿或承诺获批。

## 官费试算怎么读

以下金额核对于 2027 年 1 月 1 日。费用按自选项目计算，实际金额、适用条件、币种和税费以办理时的官网或后台为准。

- [商标局缴费指南](https://sbj.cnipa.gov.cn/shbjfzn/2026/1228/2000000066.html)中，接受电子发文的普通网上商标申请，每件每类前 10 个商品或服务项目 270 元，多一个加 27 元。两件标志各申报同一类的 11 项，试算为 594 元。另一类别另加一行。
- [美国商标基础申请](https://www.uspto.gov/trademarks/trademark-fee-information)每件每类 350 美元，尚可能发生附加费、使用证明与律师费。[美国标准电子版权申请](https://www.copyright.gov/about/fees.html)每份 65 美元。先确认是否适用标准申请和哪些部分可主张权利。
- [欧盟商标](https://www.wipo.int/wipolex/en/legislation/details/18298)电子申请和[英国商标](https://www.gov.uk/how-to-register-a-trade-mark/start-your-application)标准网上申请分段计费。[日本的申请费](https://laws.e-gov.go.jp/law/335CO0000000020)与[获准后的十年注册费](https://laws.e-gov.go.jp/law/335CO0000000019)各自添加。日本一件一类申请费为 12,000 日元，另加该类获准后一次缴清的 32,900 日元，两笔合计 44,900 日元。
- [Steam Direct](https://partner.steamgames.com/steamdirect/?l=schinese)每款产品 100 美元或当地等值金额，另有等待、审核与[费用回收条件](https://partner.steamgames.com/doc/gettingstarted/appfee?l=schinese)。商店收费、登记和知识产权保护分开核算。

页面、打印和工作包都按原币分别合计。例子中一个标志向美国、欧盟、英国各直接申请两类，分别按普通电子路径计算，基本申请费为 700 美元、900 欧元、265 英镑。如需美国意向使用后续程序、代理或其他服务，再按实际情况增列。多国国际注册请改用 [WIPO 计算器](https://madrid.wipo.int/feecalcapp/)询价，避免对同一范围重复计费。

新版能读取先前导出的计划。使用新增选项后请保留新版页面或对应源码，旧版会拒绝未知费用类型。清单增加的事项默认待整理，原有记录仍按事项编号对应。

## 项目里已有的工具

- [权属、登记和发行](PUBLISHING.md)讲解申请材料、独立网页包和保密边界。`npm run records` 整理程序交存核对稿。`npm run records:us` 另按美国程序材料的取样方式生成核对稿。两者都可以加 `-- --scope=editor` 单独收集创作工具代码，内置范例和图形仍要另核来源。
- [分地区发行手册](MARKETS.md)提供海外商标、分级、数据与平台流程。要核对某款游戏的具体素材、版本及授权，使用创作器内部包中的 `Review.html`。
- [录制器](TOUR.md)保留实际操作、选项和原始画面。需送审时另按要求核对所有系统、隐藏路线和适用的登录与未成年人保护演示。
