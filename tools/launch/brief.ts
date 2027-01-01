/** @file 生成可编辑的接洽提纲。只带出选择的产品范围，刻意不附材料编号、费用或核验状态。 */
import { type Plan, features, products, regions, stores, scope } from './profile.ts'
const productEn = {
  library: 'software development library',
  editor: 'game creation tool',
  game: 'video game',
}
const regionsEn = {
  cn: 'Mainland China',
  us: 'United States',
  eu: 'European Union',
  uk: 'United Kingdom',
  jp: 'Japan',
  kr: 'South Korea',
  tw: 'Taiwan',
  other: '[additional territories]',
}
const storesEn = {
  source: 'public source repository',
  direct: 'our own website or download',
  itch: 'itch.io',
  steam: 'international Steam store',
  apple: 'Apple App Store',
  google: 'Google Play',
}
const featuresEn = {
  example: 'playable sample',
  paid: 'commercial use',
  online: 'online services or telemetry',
  youth: 'intended for children',
  plugins: 'third-party scripts',
  community: 'user submissions or communication',
  ai: 'generative AI used in development',
  live: 'live generation',
  random: 'paid random items',
}

export function summary(plan: Plan) {
  const p = plan.profile
  return [
    products[p.product],
    p.regions.map((i) => regions[i]).join('、'),
    p.stores.map((i) => stores[i]).join('、'),
    p.features.map((i) => features[i]).join('、'),
  ]
    .filter(Boolean)
    .join('　/　')
}
const lines = (data: (string | false)[]) => data.filter((v) => typeof v === 'string').join('\n')
/** @brief 可先向平台或出版单位核对条件。未填写的事实留给当事人，不生成许可承诺。 */
export function brief(plan: Plan) {
  const { profile: p } = plan
  const { has, game, is, uses, paid, ai } = scope(p)
  const name = plan.name || '［填写作品名］'
  const main = has('cn') && game
  const rights = p.rights !== 'original'
  return lines([
    '内部草稿　/　发送前请核实收件人、删除提示、补齐方括号并核对保密范围。',
    '',
    main
      ? '主题　咨询《' + name + '》在中国大陆的出版与运营安排'
      : '主题　咨询「' + name + '」的发行条件与材料',
    '',
    '您好！',
    '我们正在评估以下产品的发行条件，希望先确认贵方的业务范围和办理方式。',
    '拟用名称　' + name + '　' + (plan.version || '［版本］'),
    '计划范围　' + summary(plan),
    '作品概述　［简述实际内容、受众、终端和取得方式］',
    '开发与权利主体　［写明主体类别、注册地、合作与授权关系，不附证件］',
    '商业模式　' +
      (paid ? '［写明买断、广告、内购或其他结算方式］' : '［说明是否收费、捐赠或存在其他收益］'),
    '服务与更新　［说明账号、上传、网络服务、更新和运营分工］',
    '',
    '想请贵方先确认以下事项。',
    main &&
      '· 贵方是否受理这一类独立作品？出版单位、运营单位分别是哪家？如何核验网络游戏出版范围及运营所需的 ICP 证？',
    main &&
      '· 根据现有产品形态与权属，应核对哪类审批手续？中文名称、授权链、著作权证明与合同登记如何准备？',
    main && '· 审读和补正、实名防沉迷接入、全流程实机展示、测试和运营变更分别由谁负责？',
    !main && '· 贵方是否支持上述产品类别和目标市场？有哪些硬件、签名、分级、资料语言与主体要求？',
    p.product !== 'game' && '· 请确认工具、示例及用户创作内容需要如何拆分申报或审核。',
    (is('plugins') || is('community')) &&
      '· 扩展脚本、导入和用户作品的许可与审核分别需要哪些证明和限制？',
    ai && '· 辅助开发、面向玩家的预生成内容与运行时生成分别需要哪些声明？',
    rights && '· 如有第三方权利或尚未完成的授权，需要哪些范围、合同和证明？',
    '· 能否提供材料清单、各阶段预计周期、费用分项、补正及退款条件，以及保密和终止安排？',
    '',
    '如需内部测试，可先协商保密和访问范围。感谢指引。',
    '［签名及公开业务联系方式］',
    '',
    '───────────────────',
    'Draft for an overseas platform or publisher. Confirm the facts and remove the instructions before sending.',
    '',
    'Subject  Distribution requirements for ' + (plan.name || '[working title]'),
    '',
    'Hello,',
    'We are reviewing distribution options for the following project and would like to know whether it fits your current program.',
    '',
    'Product  ' +
      (plan.name || '[working title]') +
      '  ' +
      (plan.version || '[version]') +
      ' · ' +
      productEn[p.product],
    'Markets  ' + p.regions.map((r) => regionsEn[r]).join(', '),
    'Channels  ' + p.stores.map((k) => storesEn[k]).join(', '),
    !!p.features.length && 'Features for review  ' + p.features.map((k) => featuresEn[k]).join(', '),
    'Project  [description, audience, platform and delivery method]',
    'Rights and distribution  [developer, publisher, territories, business model and rights still to be cleared]',
    '',
    'Which entity, delivery, rating and rights requirements apply to this product? What should we provide for review, in which languages and formats?',
    (is('plugins') || is('community')) &&
      'How should we handle imported scripts, sample games and user-created content?',
    ai &&
      'Which disclosures do you require for assisted development, pre-generated content and live generation?',
    (uses('steam') || uses('apple') || uses('google')) &&
      'Could you confirm the store submission process, build requirements and any mandatory testing or waiting periods?',
    'Please specify the scope of services, fees, expected review stages, responsibilities for updates, revisions, refunds and confidentiality terms.',
    '',
    'We can discuss a private build once the scope of access is clear. Thank you.',
    '[signature and business contact]',
    '',
  ])
}
