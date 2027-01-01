/** @file 境外登记与分级。只选择实际计划开放的市场。 */
import { scope, type Profile } from './profile.ts'
import type { Add } from './tasks.ts'

export function abroad(p: Profile, add: Add) {
  const { has, uses, game, ai } = scope(p)
  if (has('us')) {
    add(
      'us-filings',
      'register',
      '美国版权登记按实际新增贡献申报',
      '需要登记时，先核实 eCO 适用的申请类型、发表事实、申请人及作者。程序核对 Circular 61，非保密原始程序一般交存首尾各 25 页，50 页以内交全部。修订程序需涵盖本次新增部分。既有、第三方和不主张的材料分开说明，再缴费并按指引交存。游戏视听内容是否同案需另查权属和发表条件。',
      '登记范围、交存样本、付款凭据和案件编号。',
      'usCopyright',
      'usCode',
      'usCost',
    )
    if (ai)
      add(
        'us-human',
        'register',
        '在美国登记中说明 AI 材料',
        '按版权局指引说明人类原创部分。超出微量的生成材料需要披露并排除，具体说明单独创作、编排或创作性修改。不把模型列为作者。',
        '作者说明、Limitation of Claim 填写依据、修改记录。',
        'usAI',
      )
    add(
      'us-tm',
      'register',
      '美国商标先检索，核实代理义务',
      '在 USPTO 检索在先标志与关联商品。核对所有人、商品服务类别和申请基础，例如已经商业使用或有真实使用意图。住所位于美国境外的申请人须按规定由美国执业律师代理。',
      '检索和代理记录、使用证据或意向依据、申请序号。',
      'usTMSearch',
      'usTM',
      'usLawyer',
      'usTMPrice',
    )
    if (game)
      add(
        'us-content',
        'publish',
        '核对北美商店接受的游戏评级',
        'ESRB 对实体和数字发行采用不同流程。数字渠道若参加 IARC，按该商店问卷提交。核对暴力程度、恐怖元素、互动和随机购买，包含隐藏结局。',
        '商店确认、分级问卷、结果及适用版本。',
        'northAmerica',
        'iarc',
      )
    add(
      'us-age',
      'publish',
      '排查面向儿童的个人信息处理',
      '美国 COPPA 涉及面向未满 13 岁儿童并收集个人信息的商业网络服务，以及实际知道收集该年龄儿童个人信息等情形。核实通知、可验证的监护人同意、删除和留存。',
      '适用性判断、收集项目、家长权利和处置流程。',
      'usChildren',
    )
  }
  if (has('eu')) {
    add(
      'eu-brand',
      'register',
      '选成员国商标或欧盟商标',
      '仅面向单一成员国时可先查当地国家注册途径。计划在多个成员国经营，可比较 EUIPO 的欧盟商标。先查近似。若在欧洲经济区内无住所、主要营业地或真实有效的工商业机构，除提交申请外，后续程序一般需合资格代理。核实条例第 119、120 条的适用要求。',
      '目标国家、检索记录及申请路线。',
      'euTM',
      'brandSearch',
      'euSearch',
      'euFee',
    )
    add(
      'eu-data',
      'publish',
      '逐国核对消费者保护和隐私',
      '向欧盟境内个人提供商品或服务、监测其行为时，核实 GDPR 适用范围和数据处理依据。涉及儿童、境外转移、第三方 SDK 或广告，逐项复核各国要求。核对付费条款、税务、退款和客服语言。',
      '隐私说明、服务商和跨境安排、权利请求处理办法。',
      'gdpr',
      'euPrivacy',
    )
    if (uses('steam') && game)
      add(
        'germany',
        'store',
        '如果向德国发行 Steam 游戏',
        '在 Steamworks 完成内容调查并取得德国所需的年龄分级。只在 USK 直接评定且覆盖相同版本时填写相应 USK 结果。其他参与 IARC 的商店给出的评级不能直接照填。',
        '德国商店显示状态与匹配当前版本的调查结果。',
        'steamDE',
      )
    if (uses('apple'))
      add(
        'eu-app',
        'store',
        '确认欧盟 App Store 交易者身份',
        '在 App Store Connect 处理交易者声明和验证。属于交易者时按平台要求提供可公示的地址、电话与邮箱，预先规划个人资料的公开范围。',
        '后台验证与公开联系方式记录。',
        'appleTrade',
      )
  }
  if (has('uk'))
    add(
      'uk-brand',
      'register',
      '英国单独申请商标',
      '英国版权通常自动产生。商标通过 UK IPO 检索并按需要单独申请，核实有效送达地址、商品服务分类和缴费规则。另核对英国适用的消费者、数据保护、分级和税务要求。',
      '英国检索、地址安排、申请记录及服务条款。',
      'ukTM',
      'ukSearch',
      'ukFee',
      'ukAddress',
      'ukCopyright',
    )
  if (has('jp')) {
    add(
      'jp-brand',
      'register',
      '核实日文名称和在先权利',
      '使用 J-PlatPat 检索日文、读音、罗马字与图形，分开核对申请费和获准后的注册费。在日本没有住所、居所或营业所时，一般需当地代理，核对商标法第 77 条和特许法第 8 条。另行确认译名、字体、翻译、配音和宣传权利。',
      '日语名称、检索记录和译本授权。',
      'japanSearch',
      'japanCR',
      'jpApply',
      'jpReg',
      'jpAct',
      'jpPat',
      'madrid',
    )
    if (game)
      add(
        'jp-content',
        'publish',
        '按日本发行设备确认分级',
        'CERO 适用于其说明范围内的家用游戏。电脑、网页、手机和主机按各自平台要求核实。准备典型玩法、过场、隐藏指令、隐藏内容和最强表现。',
        '渠道确认及日文审查材料。',
        'japan',
        'iarc',
      )
  }
  if (has('kr')) {
    add(
      'kr-brand',
      'register',
      '核对韩国商标',
      '在 KIPRIS 检索韩文、罗马字及相关图形，核实商品分类、韩国主管机关及当地代理要求。',
      '检索与申请途径记录。',
      'koreaSearch',
      'madrid',
    )
    if (game)
      add(
        'kr-content',
        'publish',
        '确认韩国分级渠道',
        '向商店或 GRAC 确认能否通过获指定平台的自行分级流程处理，以及内容是否超出指定范围。需单独办理时按 GRAC 要求申报。',
        '渠道答复和分级记录。',
        'korea',
        'koreaSelf',
      )
  }
  if (has('tw')) {
    add(
      'tw-brand',
      'register',
      '单独查台湾地区商标',
      '按当地商品服务项目检索繁体名称、英文和图形，核实申请资格及代理要求。',
      '名称检索和申请记录。',
      'twSearch',
    )
    if (game)
      add(
        'tw-content',
        'publish',
        '核实台湾地区分级、标示和运营',
        '上市前核实分级、标示与信息登录要求。依主管部门问答，大陆地区发行的游戏软件应通过在台授权运营商办理分级登录，先核实实际主体和准入。',
        '运营协议、分级标示、登录与更正记录。',
        'taiwan',
        'twHelp',
      )
  }
  if (has('other'))
    add(
      'other-region',
      'publish',
      '先写明具体发行地',
      '逐一确认国家或地区、设备、签约主体、本地代理、营业许可、内容评级、知识产权、未成年人、数据保护、消费者及税务要求。获得当地书面意见前保留受限范围。',
      '逐地清单、主管部门入口及回复。',
      'global',
      'brandSearch',
      'iarc',
    )
}
