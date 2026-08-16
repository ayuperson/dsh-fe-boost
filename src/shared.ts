/**
 * Shared helpers: cwd resolution from the calling agent session, minimal
 * fs/git wrappers, and content-block rendering.
 */

import { execFileSync } from 'node:child_process'
import {
  existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs'
import { basename, join, relative, resolve } from 'node:path'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import type { ToolRunContext } from '@deepseek-ai/dsh-tools'

/** One text content block (the only render shape these tools emit). */
export function text(value: string): ContentBlock[] {
  return [{ type: 'text', text: value }]
}

/**
 * Resolve the project working directory for a tool call:
 * explicit arg > calling agent session cwd > process.cwd().
 */
export function resolveCwd(args: { cwd?: string }, exec: ToolRunContext): string {
  if (args.cwd !== undefined && args.cwd !== '') return resolve(args.cwd)
  // The agent's session carries the validated workspace cwd in its meta.
  const sessionCwd = (exec.agent as { session?: { meta?: { cwd?: string } } } | undefined)?.session?.meta?.cwd
  if (sessionCwd !== undefined && sessionCwd !== '') return sessionCwd
  return process.cwd()
}

/** Run a git command in one directory; returns stdout trimmed, throws on failure. */
export function git(cwd: string, ...args: string[]): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

/** True when a path exists (file or directory). */
export function exists(p: string): boolean {
  return existsSync(p)
}

/** Read a file as UTF-8; undefined when missing. */
export function readText(p: string): string | undefined {
  if (!existsSync(p)) return undefined
  try {
    return readFileSync(p, 'utf8')
  } catch {
    return undefined
  }
}

/** Write a file atomically (tmp + rename), creating parents. */
export function writeText(p: string, content: string): void {
  const dir = p.slice(0, Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')))
  if (dir !== '' && !existsSync(dir)) {
    mkdirSync(dir, { recursive: true })
  }
  const tmp = p + '.tmp-' + process.pid
  writeFileSync(tmp, content, 'utf8')
  try {
    renameSync(tmp, p)
  } catch {
    // Windows rename over existing file can fail; retry after unlink.
    try { unlinkSync(p) } catch { /* ignore */ }
    renameSync(tmp, p)
  }
}

/** Recursively list files under a directory (depth-limited, ignores node_modules/.git). */
export function listFiles(root: string, maxDepth = 3, _depth = 0, out: string[] = []): string[] {
  if (_depth > maxDepth) return out
  let entries: string[]
  try {
    entries = readdirSync(root)
  } catch {
    return out
  }
  for (const entry of entries) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'dist' || entry === 'lib') continue
    const full = join(root, entry)
    let stat
    try {
      stat = statSync(full)
    } catch {
      continue
    }
    if (stat.isDirectory()) {
      listFiles(full, maxDepth, _depth + 1, out)
    } else if (stat.isFile()) {
      out.push(full)
    }
  }
  return out
}

/** Render a path relative to a base (or basename when outside). */
export function rel(base: string, p: string): string {
  const r = relative(base, p)
  return r.startsWith('..') ? basename(p) : r
}

/** Strip BOM and normalize CRLF for stable comparison. */
export function normalize(text: string): string {
  return text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
}
