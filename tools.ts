import { tool } from '@langchain/core/tools'
import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { exec } from 'node:child_process'
import { promisify } from 'node:util'
import { ReadFileTool, WriteFileTool } from '@langchain/classic/tools'
import { NodeFileStore } from '@langchain/classic/stores/file/node'
import type { StructuredTool } from '@langchain/core/tools'

// 转成Promise化exec，支持async/await
const execAsync = promisify(exec)

const listDirectoryShell = tool(
  async ({ dirPath = './' }) => {
    try {
      // 解析绝对路径
      const targetDir = path.resolve(dirPath)
      // 执行 ls -a 命令，-a 展示隐藏文件
      const { stdout, stderr } = await execAsync(`ls -a "${targetDir}"`, {
        cwd: targetDir, // 指定命令执行工作目录
      })

      if (stderr) {
        return `ls命令警告输出：${stderr}`
      }
      // 按换行分割文件列表返回
      return stdout.trim()
    } catch (e: any) {
      return `ls目录读取失败：${e.message}`
    }
  },
  {
    name: 'listDirectoryShell',
    description:
      'List the contents of a directory using shell ls -a command, include hidden files',
    schema: z.object({
      dirPath: z.string().optional(),
    }),
  },
)

const listDirectory = tool(
  async ({ dirPath = './' }) => {
    try {
      const entries = await fs.readdir(path.resolve(dirPath), {
        withFileTypes: true,
      })
      const list = entries.map((item) => {
        return `${item.isDirectory() ? '[文件夹]' : '[文件]'} ${item.name}`
      })
      return list.join('\n')
    } catch (e: any) {
      return `目录读取失败：${e.message}`
    }
  },
  {
    name: 'listDirectory',
    description: 'List the contents of a directory',
    schema: z.object({
      dirPath: z.string().optional(),
    }),
  },
)

export const createFileTools = async (): Promise<StructuredTool[]> => {
  const storePath = path.resolve(process.cwd())
  const fileStore = new NodeFileStore(storePath)
  const readFileTool = new ReadFileTool({ store: fileStore })
  const writeFileTool = new WriteFileTool({ store: fileStore })
  return [
    readFileTool,
    writeFileTool,
    listDirectoryShell,
    listDirectory,
  ] as unknown as StructuredTool[]
}
