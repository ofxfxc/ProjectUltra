import { checkStarter } from './check-starter.mjs'
import { withResources } from './resources.mjs'
import { tryResources } from './resources/upgrade.mjs'

if (process.argv.includes('--resources'))
  await checkStarter(undefined, (project) => withResources((assets) => tryResources(project, assets)))
else await checkStarter()
