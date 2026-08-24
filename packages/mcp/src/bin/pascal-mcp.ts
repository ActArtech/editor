#!/usr/bin/env node
// Load shims FIRST so any subsequent core import sees the RAF polyfill.
import '../bridge/node-shims'

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { loadPlugin } from '@pascal-app/core'
import { SceneBridge } from '../bridge/scene-bridge'
import { version } from '../index'
import { createPascalMcpServer } from '../server'
import { createSceneStore } from '../storage'
import { connectHttp } from '../transports/http'
import { connectStdio } from '../transports/stdio'

const HELP = `pascal-mcp — MCP server for the Pascal editor

USAGE:
  pascal-mcp [--stdio | --http --port <n>] [--scene <path>]

OPTIONS:
  --stdio          Use stdio transport (default)
  --http           Use Streamable HTTP transport
  --port <n>       HTTP port (default 3917)
  --host <host>    HTTP bind host (default 127.0.0.1)
  --auth-token <t> Bearer token required for HTTP calls
  --cors-origin <o> Repeatable allowed HTTP CORS origin
  --scene <path>   Initial scene JSON to load
  --plugin <path>  Load a node-pack plugin module (repeatable; also PASCAL_MCP_PLUGINS, comma-separated)
  --version        Print version
  --help           Print this help
`

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      stdio: { type: 'boolean', default: false },
      http: { type: 'boolean', default: false },
      port: { type: 'string', default: '3917' },
      host: { type: 'string', default: '127.0.0.1' },
      'auth-token': { type: 'string' },
      'cors-origin': { type: 'string', multiple: true, default: [] },
      scene: { type: 'string' },
      plugin: { type: 'string', multiple: true },
      help: { type: 'boolean', default: false },
      version: { type: 'boolean', default: false },
    },
  })

  if (values.help) {
    console.log(HELP)
    process.exit(0)
  }

  if (values.version) {
    console.log(version)
    process.exit(0)
  }

  const store = await createSceneStore()

  // Load node-pack plugins so registry-known kinds validate through the same
  // two-stage parse the editor store uses (see SceneBridge.parseSceneNode).
  // Module paths come from --plugin and PASCAL_MCP_PLUGINS; each module must
  // export a Plugin ({ id, apiVersion, nodes }) — the trees-plugin shape.
  const pluginSpecs = [
    ...(values.plugin ?? []),
    ...(process.env.PASCAL_MCP_PLUGINS?.split(',').filter(Boolean) ?? []),
  ]
  for (const spec of pluginSpecs) {
    const mod = await import(pathToFileURL(path.resolve(spec)).href)
    const plugins: unknown[] = Object.values(mod)
    let loaded = 0
    for (const candidate of plugins) {
      if (
        candidate &&
        typeof candidate === 'object' &&
        'id' in candidate &&
        'apiVersion' in candidate &&
        'nodes' in candidate
      ) {
        loadPlugin(candidate as Parameters<typeof loadPlugin>[0])
        loaded++
      }
    }
    console.error(`[pascal-mcp] loaded ${loaded} plugin(s) from ${spec}`)
  }

  const createServer = () => {
    const bridge = new SceneBridge()
    if (values.scene) bridge.loadJSON(readFileSync(values.scene, 'utf8'))
    else bridge.loadDefault()
    return createPascalMcpServer({ bridge, store })
  }

  if (values.http) {
    const portNum = Number.parseInt(values.port ?? '3917', 10)
    if (!Number.isFinite(portNum) || portNum < 0 || portNum > 65_535) {
      throw new Error(`invalid --port value: ${values.port}`)
    }
    const handle = await connectHttp(createServer, portNum, {
      host: values.host,
      authToken: values['auth-token'],
      allowedOrigins: values['cors-origin'],
      ...(process.env.PASCAL_INSTANCE_ID
        ? {
            health: {
              version: process.env.PASCAL_RUNTIME_VERSION ?? version,
              instanceId: process.env.PASCAL_INSTANCE_ID,
            },
          }
        : {}),
    })
    console.error(`[pascal-mcp] HTTP server listening on ${handle.host}:${handle.port}`)
    const shutdown = async () => {
      try {
        await handle.close()
      } finally {
        process.exit(0)
      }
    }
    process.on('SIGINT', shutdown)
    process.on('SIGTERM', shutdown)
  } else {
    // --stdio is the default when no transport flag is passed.
    await connectStdio(createServer())
    console.error('[pascal-mcp] stdio server running')
  }
}

main().catch((err) => {
  console.error('[pascal-mcp] fatal:', err instanceof Error ? (err.stack ?? err.message) : err)
  process.exit(1)
})
