import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadPlugin, type Plugin } from '@pascal-app/core'

export function isPluginManifest(candidate: unknown): candidate is Plugin {
  return (
    !!candidate &&
    typeof candidate === 'object' &&
    'id' in candidate &&
    'apiVersion' in candidate &&
    'nodes' in candidate
  )
}

/** Same source list as `pascal-mcp --plugin` plus `PASCAL_MCP_PLUGINS`. */
export function resolveMcpPluginSpecs(options: {
  pluginFlags?: string[]
  envVar?: string | undefined
}): string[] {
  return [...(options.pluginFlags ?? []), ...(options.envVar?.split(',').filter(Boolean) ?? [])]
}

/**
 * Import each module path and `loadPlugin` every Plugin-shaped export.
 * Used by the stdio/http boot path so tests can load packs the same way.
 */
export async function loadMcpPluginModules(specs: string[]): Promise<number> {
  let total = 0
  for (const spec of specs) {
    const href = pathToFileURL(path.resolve(spec)).href
    const mod: Record<string, unknown> = await import(href)
    for (const candidate of Object.values(mod)) {
      if (!isPluginManifest(candidate)) continue
      await loadPlugin(candidate)
      total++
    }
  }
  return total
}
