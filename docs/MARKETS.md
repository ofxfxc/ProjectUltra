# 在不同市场发行 ProjectUltra 作品

核对日为 2027 年 1 月 1 日。配合[权属、登记和发行](PUBLISHING.md)使用。本文提供核对步骤，正式申请前请核实当地新规与个案分类。下方链接均可直接查看主管部门或平台的说明。

[商标申请手册](TRADEMARKS.md)列出商品与服务编号、申报条件及中美欧英日官费。[发行准备页](LAUNCH.md)可以按地区和渠道筛选办理事项，试算部分费用，并把待问问题与工作记录分开。

## 先定产品，再定发行地区

**先准备三张不同的产品单。** 给软件登记机构、游戏出版单位和应用商店的材料用途不同。引擎、编辑器和每款成品各自固定名称、版本、权利人、更新范围和发行渠道。

| 准备发行的版本 | 用哪份材料说明 |
| --- | --- |
| 引擎开发库 | 记录五个模块、源文件、现有 MIT 许可、真实开发与合作关系。准备版本差异和人工创作说明 |
| 创作工具 | 列出可玩样作、插件机制、导入、执行和联网行为。以实际功能确认能否按开发工具提交 |
| 独立游戏 | 将人物、文本、图像、音乐与录音、插件、字体、翻译及宣传授权分开归档。记录实际付费、受众和联机方式 |

**在中国大陆申请。** 先核对[中国版权保护中心的软件登记材料](https://www.ccopyright.com.cn/index.php?optionid=1080)，到[国家知识产权局](https://sbj.cnipa.gov.cn/trademark-query)检索名称和图形。需要保护的文字和图形按实际商品服务分别评估，避免借用其他游戏的标志和角色。

计划在中国大陆提供网页或网络下载游戏，先拿产品单找具备相应出版范围的单位。按[国产网络游戏审批](https://www.nppa.gov.cn/bsfw/xksx/cbfxl/wlcbfwspsx/202210/t20221013_600725.html)或[境外著作权人授权游戏审批](https://www.nppa.gov.cn/bsfw/xksx/cbfxl/wlcbfwspsx/202210/t20221013_600723.html)确认路径。核对代理合同、运营资质、内容审读、实名防沉迷及适用备案。要让出版单位确认下载单机和工具内可玩内容的适用要求。

**在境外准备。** 先选一两个市场，确定能签约、收款和处理退款的主体。先查目标市场的在先商标及内容限制，再决定翻译与营销预算。可通过[马德里体系](https://www.wipo.int/en/web/madrid-system/how_to/file/index)指定多个成员，当地仍会独立审查。多数国家在符合条件时自动保护版权，[WIPO 的版权问答](https://www.wipo.int/en/web/copyright/faq-copyright)说明了登记和证明的区别。

## 在美国登记哪部分作品

**按人类贡献划定范围。** 美国版权登记可以留下权利记录。具体提交办法见[美国版权局登记入口](https://www.copyright.gov/registration/)与 [Circular 61](https://www.copyright.gov/circs/circ61.pdf)。在美国发行还要分别处理商标、商店、税务和隐私等事项。

1. 确认申请人、实际作者、创作年份、发表状态、首次发表国家和日期。查证公开仓库的开放方式与分发记录。发版日期、提交日期和版权法意义上的首次发表需要分别判断。
2. 列出此次真正新增的、具备独创性的作者贡献。对既有版本或衍生软件，核查此前已发表、已登记、公有领域和由第三方拥有的代码。按情况在 *Limitation of Claim* 中说明排除和新增的部分。贡献者权利未理清时，先确定权属。
3. [AI 材料指引](https://www.copyright.gov/ai/ai_policy_guidance.pdf)要求说明人类作者创作了什么。超过微量的 AI 生成材料应明确排除，按情况描述人类的创作性选择、编排及修改。不得将软件工具或模型列成人类作者。保存可还原修改过程的工程与稿件。
4. 程序和游戏视听内容的版权归同一方所有，而且已发表时作为同一单元一并发表，才考虑同一申请覆盖两部分。已经单独公开的通用引擎与以后制作的游戏通常需要分开评估。只登记代码时，角色、美术、配乐和录音还要分别查权。
5. 按登记系统要求填表、交费并交存符合要求的作品副本。确认费率、附件格式、权利声明和通信地址，保存案件号和补件期限。合同与身份证件通过正式受理渠道提交。

**商标另走流程。** 如要保护软件名称与图标，先查[美国专利商标局](https://www.uspto.gov/trademarks/apply)的在先标志、申请基础与商品服务范围。住所位于美国境外的申请人须核对并遵守[美国执业律师代理要求](https://www.uspto.gov/trademarks/basics/why-hire-private-trademark-attorney)。商店允许重名或域名可注册都不能证明商标可用。

## 取出美国源程序核对稿

使用 Node.js 22.18 或更新版本，在仓库根目录运行。程序只读本地文件和版本记录，不会上传材料。以下例子把已有标签 v0.16.0 作为比较基线，正式使用要根据申请作品的历史替换。

```sh
npm run records:us
npm run records:us -- --from=v0.16.0
npm run records:us -- --scope=editor --from=v0.17.0
```

结果在每次新建的 `dist/records-us-…` 目录。指定 `--from` 需要干净的程序目录和本机可用的祖先标签或完整提交号。源码 ZIP 没有提交历史，请去掉 `--from`。默认核对引擎五个公开模块。`--scope=editor` 单独核对 `src/maker`，只跟踪该目录内的修订，输出目录为 `dist/records-us-editor-…`。两种工具的程序范围与[登记材料说明](PUBLISHING.md)一致。比较基线请按实际旧版选择，示例标签不代表已有登记。

| 文件 | 应当核对什么 |
| --- | --- |
| `source.html` | 非保密程序的首尾各 25 页，短至 50 页或以下整份提供并告知受理方。无明确前后顺序的程序应核对取样能否代表首尾内容 |
| `revisions.html` | 至少有 50 页含变更时，额外提供 50 页候选。新材料遍布程序时核对首尾页。新材料不在首尾页时核对含新材料的 50 页。其他情况先向版权局确认 |
| `manifest.json` | 核对原始分页、文件路径、行号、变更与声明位置。删除、格式化和改写都有可能影响判断。算法不能识别独创性 |
| `LICENSE.txt` | 仓库的许可副本。程序本身有版权声明时，还应按规则附上含该声明的页面 |
| `SHA256SUMS` | 在对应源码根目录复算并保留。可用于核对版本 |

**不要直接把目录作为附件。** 依据 [Circular 61 第 3 至 6 页](https://www.copyright.gov/circs/circ61.pdf)选用适合该版本的材料。首面标明程序名称和版本，打印时检查长行、中文与页号。截图无法替代脚本源程序。含商业秘密时，先查专门的遮盖和交存要求，切勿直接提交未遮盖稿。

## 欧洲和英语市场的特殊检查

**把商标保护范围画清。** 同一款游戏的中文名、罗马字、日本发行名、图形商标可能不同。保存每个市场的检索词、类似标志、申请类别和审查意见。

- [欧盟商标](https://europa.eu/youreurope/business/growing/protecting-intellectual-property/trade-marks/index_en.htm)可通过 EUIPO 申请。只在一个国家经营时也可先查该国渠道。英国单独核对 [UK IPO](https://www.gov.uk/how-to-register-a-trade-mark)。直接向英国申请时准备[有效送达地址](https://www.gov.uk/guidance/address-for-service-for-intellectual-property-rights)，通常位于英国、直布罗陀或海峡群岛，官方还接受马恩岛。
- **德国 Steam。** 发行游戏需要德国年龄分级。按[德国商店说明](https://partner.steamgames.com/doc/gettingstarted/contentsurvey/germany)完成内容问卷。只有 USK 直接审查且正好覆盖所售版本时，才填写对应的 USK 评级。其他商店通过 IARC 自动产生的 USK 评级不能照填。完成问卷仍需符合当地内容限制。
- **欧盟 App Store。** 按[交易者身份规定](https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-trader-requirements/)确定身份。交易者要准备供验证和公示的地址、电话和邮箱。个人开发者要提前考虑联系方式公开的影响。

**检查数据流。** 面向欧盟用户提供服务或监测其行为时核查 [GDPR 适用范围和义务](https://europa.eu/youreurope/business/governance-and-sustainability/digital-and-data-compliance/data-protection-gdpr/index_en.htm)。建立账号、本地存档、云存档、统计及支付清单，按实际情况确定处理依据、保留期、删除流程与跨境安排。

美国市场需评估 [COPPA](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)。面向未满 13 岁儿童并收集个人信息的商业网络服务，或实际知道正在收集该年龄儿童个人信息的一般服务，需按适用规定处理告知、可验证的家长同意和删除等义务。第三方广告或统计组件的标识符也要检查。

## 东亚市场和分级材料

**先问平台需要哪种分级。** 查阅分级机构对设备、商店和内容的适用范围。同一款作品的家庭主机、PC 下载、手机应用和网页版可能走不同程序。保存商店书面确认和适用版本。

| 发行地 | 核查路径 |
| --- | --- |
| 日本 | [CERO](https://www.cero.gr.jp/en/publics/index/17/) 说明其对象为在日本销售的相应家庭用游戏。向目标平台确认具体要求，提交典型玩法、过场与最强烈表现。隐藏指令、秘籍、可选和隐藏内容也在审查范围内 |
| 韩国 | 向 [GRAC](https://www.grac.or.kr/english/process/processCase1.aspx) 或上架渠道确认是否需要单独申请。[自行分级制度](https://www.grac.or.kr/english/enforcement/IndependentRating.aspx)面向获指定且在授权范围内的业务主体。开发者不能自行填写一个年龄数字作为认定结果 |
| 台湾地区 | 对照[游戏软件分级管理办法第十、十一条](https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0030086)办理上市前分级标示与信息登录。如产品属于中国大陆游戏，[主管部门问答](https://gamerating.adi.gov.tw/Faq?itemid=4&mid=14)要求授权当地业者代理并提交相应文件。先核实产品归类，确认合同期限与续约流程 |
| 参与 IARC 的商店 | [IARC 流程](https://globalratings.com/how-iarc-works/)允许在其他参与渠道使用证书编号调取评级。核对渠道是否接受、内容是否仍一致、当地还需哪些手续 |

**如何给审查方看分支。** 可用[本地录制器](TOUR.md)留存画面、按键和时间码，发送前另查权利及隐私范围。 从一个干净存档录制正常流程。另存进入隐藏房间、敌人濒危反应、失败、战斗结果和每个结局前的测试点。给每段附语言、按键、触发条件、时间码和还原办法。核查支线、最强烈的对白和画面、付费或随机物品、在线互动、用户上传和外部链接。

## 上线前的最后一次复核

**第一步，把候选版本封存。** 在创作器内保存草稿、源工程、网页发行包和内部核对包。保存插件原件、授权和翻译记录。确认每个渠道的网页包或签名应用能从干净设备启动、正常存读、查看署名、切换语言并退出。内部核对表单独保管。

**第二步，选择发行渠道。**

- [itch.io 网页项目](https://itch.io/docs/creators/html5)可以用根目录包含 `index.html` 的 ZIP 验证。保持草稿或受限状态，检查窗口尺寸、移动端、音频解锁、离线依赖和嵌入环境的存档持久性。按[质量指南](https://itch.io/docs/creators/quality-guidelines)核对标签和兼容性。HTML5 在线模式只接受捐赠，售卖下载访问权请核对 Downloadable 类型。
- [Steam Direct](https://partner.steamgames.com/steamdirect/?l=schinese)列有费用、身份验证和时间要求。按[发布步骤](https://partner.steamgames.com/doc/store/releasing)先提交商店页审核，再提交构建审核。留出修改时间，核清等待期与“即将推出”展示期。后台最终发布由授权人员操作。按[内容调查](https://partner.steamgames.com/doc/gettingstarted/contentsurvey?l=schinese)说明实际 AI 使用与玩家可见内容。
- [Apple](https://developer.apple.com/cn/app-store/review/guidelines/) 和 [Google Play](https://support.google.com/googleplay/android-developer/answer/14151465?hl=zh-Hans) 需要各自的构建、账号、测试与审核。把创作工具和玩家版区分开。逐项核查远程代码、下载插件、内购、数据收集、分级、最低功能和未成年人保护。

**第三步，按地区批准。** 每个市场记录发行主体、发行权来源、允许的变现方式、语言、平台、到期时间、备案或批准编号、内容分级、隐私联系人、责任人和暂停发行的方法。欠缺许可的版本保留在内部。游戏更新或增加新地区、新角色、联机服务和付费内容时重新核查。

**给第一次发行的作者。** 先用自己能证明权属的短篇在本地完成上述流程，再用正式平台的草稿功能测试。将获得的发行许可和可再分发的开源许可分别归档。给玩家的版本只附需要公开的声明。
