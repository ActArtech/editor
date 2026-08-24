import { spawn } from 'node:child_process'
import { generateGroundFloor } from 'D:/work/launchpad/pads/editor/packages/plugin-hagia-sophia/src/index.ts'

const MCP_CWD = 'D:/work/launchpad/pads/editor/packages/mcp'

const child = spawn('bun', ['run', 'start'], { cwd: MCP_CWD, stdio: ['pipe', 'pipe', 'pipe'] })
let buf = ''
const pending = new Map()
let nextId = 1

child.stdout.on('data', (d) => {
  buf += d.toString()
  let idx
  while ((idx = buf.indexOf('\n')) >= 0) {
    const line = buf.slice(0, idx).trim()
    buf = buf.slice(idx + 1)
    if (!line) continue
    try {
      const msg = JSON.parse(line)
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg)
        pending.delete(msg.id)
      }
    } catch {
      /* non-JSON log line */
    }
  }
})
child.stderr.on('data', (d) => process.stderr.write(d))

function request(method, params, timeoutMs = 30000) {
  const id = nextId++
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      reject(new Error(`timeout waiting for ${method}`))
    }, timeoutMs)
    pending.set(id, (msg) => {
      clearTimeout(timer)
      resolve(msg)
    })
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
  })
}

async function callTool(name, args) {
  const res = await request('tools/call', { name, arguments: args })
  if (res.error) throw new Error(`${name} error: ${JSON.stringify(res.error)}`)
  const text = res.result?.content?.map((c) => c.text ?? '').join('') ?? ''
  try {
    return JSON.parse(text)
  } catch {
    return { raw: text }
  }
}

const init = await request('initialize', {
  protocolVersion: '2024-11-05',
  capabilities: {},
  clientInfo: { name: 'hs-inject', version: '1.0.0' },
})
console.log('SERVER:', init.result?.serverInfo?.name, init.result?.serverInfo?.version)
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')

const proj = await callTool('create_project', { name: 'hagia-sophia-ground-floor' })
console.log('PROJECT:', JSON.stringify(proj).slice(0, 300))
const sceneId =
  proj.sceneId ??
  proj.projectId ??
  proj.id ??
  (JSON.stringify(proj).match(/[0-9a-f]{12}/) ?? [])[0]
if (!sceneId) throw new Error('could not determine scene id')

const scene1 = await callTool('get_scene', {})
const nodes = scene1.nodes ?? scene1.graph?.nodes ?? {}
const siteId = Object.values(nodes).find((n) => n.type === 'site')?.id
const existingLevel = Object.values(nodes).find((n) => n.type === 'level')
console.log('SCENE:', sceneId, '| site:', siteId, '| existing level:', existingLevel?.id)

let levelId = existingLevel?.id
if (!levelId) {
  const bRes = await callTool('apply_patch', {
    patches: [
      {
        op: 'create',
        node: { object: 'node', type: 'building', id: 'building_hs', name: 'Hagia Sophia', visible: true },
        parentId: siteId,
      },
    ],
  })
  console.log('BUILDING PATCH:', JSON.stringify(bRes).slice(0, 200))
  const lRes = await callTool('create_level', {
    buildingId: 'building_hs',
    elevation: 0,
    height: 10,
    label: 'Ground Floor',
  })
  console.log('LEVEL:', JSON.stringify(lRes).slice(0, 200))
  levelId = lRes.levelId ?? lRes.id ?? (JSON.stringify(lRes).match(/level_[A-Za-z0-9]+/) ?? [])[0]
}
if (!levelId) throw new Error('no level id')

const cols = generateGroundFloor()
console.log('GENERATED COLUMNS:', cols.length)

const patches = cols.map((n) => ({ op: 'create', node: { ...n, parentId: levelId } }))
for (let i = 0; i < patches.length; i += 20) {
  const slice = patches.slice(i, i + 20)
  const r = await callTool('apply_patch', { patches: slice })
  if (r.raw && r.raw.includes('failed')) throw new Error(`patch batch ${i}: ${r.raw}`)
  console.log(`PATCHED ${i + slice.length}/${patches.length}`)
}

const scene2 = await callTool('get_scene', {})
const nodes2 = scene2.nodes ?? scene2.graph?.nodes ?? {}
const hsCount = Object.values(nodes2).filter((n) =>
  String(n.type ?? '').startsWith('hagia-sophia:'),
).length
console.log('HS NODES IN SCENE:', hsCount)
console.log(`EDITOR URL: http://localhost:3002/editor/${sceneId}`)
child.kill()
process.exit(0)
