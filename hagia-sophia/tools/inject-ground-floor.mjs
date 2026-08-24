import { spawn } from 'node:child_process'
import {
  generateDomeAxis,
  generateGalleries,
  generateGroundFloor,
  generateVaults,
} from 'D:/work/launchpad/pads/editor/packages/plugin-hagia-sophia/src/index.ts'

const MCP_CWD = 'D:/work/launchpad/pads/editor/packages/mcp'

/** CLI: --phase all|ground|dome|galleries|vaults (default ground). all includes vaults. */
function parsePhase(argv) {
  const idx = argv.indexOf('--phase')
  if (idx < 0) return 'ground'
  const value = argv[idx + 1]
  if (
    value === 'all' ||
    value === 'ground' ||
    value === 'dome' ||
    value === 'galleries' ||
    value === 'vaults'
  ) {
    return value
  }
  throw new Error(
    `invalid --phase ${value ?? '(missing)'} (expected all|ground|dome|galleries|vaults)`,
  )
}

const phase = parsePhase(process.argv.slice(2))
console.log('PHASE:', phase)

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

function sceneNodes(scene) {
  return scene.nodes ?? scene.graph?.nodes ?? {}
}

function existingIds(nodes) {
  return new Set(Object.keys(nodes))
}

/** Structural Hagia Sophia assembly nodes (columns/piers/pendentives/dome). */
function isHsAssemblyNode(n) {
  const type = String(n?.type ?? '')
  const id = String(n?.id ?? '')
  if (type.startsWith('hagia-sophia:')) return true
  if (id.startsWith('block_hs-pier_') || id.startsWith('hs-')) return true
  return false
}

/** Delete stale Phase-2a block placeholders before creating real piers. */
async function removeStalePierPlaceholders(knownIds) {
  const scene = await callTool('get_scene', {})
  const nodes = sceneNodes(scene)
  const staleIds = Object.keys(nodes).filter((id) => id.startsWith('block_hs-pier'))
  if (staleIds.length === 0) return 0
  const patches = staleIds.map((id) => ({ op: 'delete', id }))
  for (let i = 0; i < patches.length; i += 20) {
    const slice = patches.slice(i, i + 20)
    const r = await callTool('apply_patch', { patches: slice })
    if (r.raw && String(r.raw).includes('failed')) throw new Error(`delete batch ${i}: ${r.raw}`)
    if (r.error) throw new Error(`delete batch ${i}: ${JSON.stringify(r.error)}`)
  }
  for (const id of staleIds) {
    knownIds.delete(id)
    console.log(`removed stale placeholder ${id}`)
  }
  return staleIds.length
}

async function applyCreateBatches(specs, levelId, knownIds) {
  const fresh = []
  for (const n of specs) {
    if (knownIds.has(n.id)) {
      console.log(`skip existing ${n.id}`)
      continue
    }
    fresh.push(n)
    knownIds.add(n.id)
  }
  const patches = fresh.map((n) => ({ op: 'create', node: { ...n, parentId: levelId } }))
  for (let i = 0; i < patches.length; i += 20) {
    const slice = patches.slice(i, i + 20)
    const r = await callTool('apply_patch', { patches: slice })
    if (r.raw && String(r.raw).includes('failed')) throw new Error(`patch batch ${i}: ${r.raw}`)
    if (r.error) throw new Error(`patch batch ${i}: ${JSON.stringify(r.error)}`)
    console.log(`PATCHED ${i + slice.length}/${patches.length}`)
  }
  return fresh.length
}

const PROJECT_NAME = 'hagia-sophia-ground-floor'

const init = await request('initialize', {
  protocolVersion: '2024-11-05',
  capabilities: {},
  clientInfo: { name: 'hs-inject', version: '1.0.0' },
})
console.log('SERVER:', init.result?.serverInfo?.name, init.result?.serverInfo?.version)
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')

// Prefer an existing scene by name (richest nodeCount) so re-runs are idempotent.
const listed = await callTool('list_scenes', { limit: 200 })
const named = (listed.scenes ?? [])
  .filter((s) => s.name === PROJECT_NAME)
  .sort((a, b) => (b.nodeCount ?? 0) - (a.nodeCount ?? 0))
let sceneId
if (named[0]?.id) {
  const loaded = await callTool('load_scene', { id: named[0].id })
  sceneId = loaded.id ?? named[0].id
  console.log(
    'LOADED EXISTING:',
    sceneId,
    '| nodes:',
    named[0].nodeCount,
    '| candidates:',
    named.length,
  )
} else {
  const proj = await callTool('create_project', { name: PROJECT_NAME })
  console.log('PROJECT:', JSON.stringify(proj).slice(0, 300))
  sceneId =
    proj.sceneId ??
    proj.projectId ??
    proj.id ??
    (JSON.stringify(proj).match(/[0-9a-f]{12}/) ?? [])[0]
}
if (!sceneId) throw new Error('could not determine scene id')

const scene1 = await callTool('get_scene', {})
const nodes = sceneNodes(scene1)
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

// Fresh inventory for idempotent skips (re-fetch after level setup).
const sceneBefore = await callTool('get_scene', {})
const knownIds = existingIds(sceneNodes(sceneBefore))

if (phase === 'ground' || phase === 'all') {
  const cols = generateGroundFloor()
  console.log('GENERATED COLUMNS:', cols.length)
  const created = await applyCreateBatches(cols, levelId, knownIds)
  console.log('COLUMNS CREATED:', created)
}

if (phase === 'dome' || phase === 'all') {
  const removed = await removeStalePierPlaceholders(knownIds)
  if (removed > 0) console.log('STALE PIERS REMOVED:', removed)
  const axis = generateDomeAxis()
  console.log('GENERATED DOME-AXIS:', axis.length)
  const created = await applyCreateBatches(axis, levelId, knownIds)
  console.log('DOME-AXIS CREATED:', created)
}

// Galleries parented to the SAME levelId as ground (single-level scene simplification —
// no separate gallery level node until multi-level support is added).
if (phase === 'galleries' || phase === 'all') {
  const galleries = generateGalleries()
  console.log('GENERATED GALLERIES:', galleries.length)
  const created = await applyCreateBatches(galleries, levelId, knownIds)
  console.log('GALLERIES CREATED:', created)
}

if (phase === 'vaults' || phase === 'all') {
  const vaults = generateVaults()
  console.log('GENERATED VAULTS:', vaults.length)
  const created = await applyCreateBatches(vaults, levelId, knownIds)
  console.log('VAULTS CREATED:', created)
}

const scene2 = await callTool('get_scene', {})
const nodes2 = sceneNodes(scene2)
const all = Object.values(nodes2)
const hsTypeCount = all.filter((n) => String(n.type ?? '').startsWith('hagia-sophia:')).length
const hsAssemblyCount = all.filter(isHsAssemblyNode).length
const pierCount = all.filter((n) => n.type === 'hagia-sophia:pier').length
const pendCount = all.filter((n) => n.type === 'hagia-sophia:pendentive').length
const domeCount = all.filter((n) => n.type === 'hagia-sophia:dome').length
const colCount = all.filter((n) => n.type === 'hagia-sophia:column').length
const archCount = all.filter((n) => n.type === 'hagia-sophia:arch').length
const galleryCount = all.filter(
  (n) => String(n.id ?? '').startsWith('hs-gallery_') || n.variant === 'gallery_verde',
).length
const groundColCount = all.filter(
  (n) =>
    n.type === 'hagia-sophia:column' &&
    !String(n.id ?? '').startsWith('hs-gallery_') &&
    n.variant !== 'gallery_verde',
).length

console.log('HS TYPE NODES (hagia-sophia:*):', hsTypeCount)
console.log('HS ASSEMBLY NODES (cols+piers+pend+dome+galleries):', hsAssemblyCount)
console.log(
  `BREAKDOWN: columns=${colCount} (ground=${groundColCount} galleries=${galleryCount}) piers=${pierCount} pendentives=${pendCount} arches=${archCount} domes=${domeCount}`,
)
console.log(
  `TOTAL hs-* assembly: ${hsAssemblyCount} | galleries=${galleryCount} (parented to same levelId=${levelId}; single-level simplification)`,
)
console.log(`EDITOR URL: http://localhost:3002/editor/${sceneId}`)
child.kill()
process.exit(0)
