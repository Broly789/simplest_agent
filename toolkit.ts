import { ReadFileTool, WriteFileTool } from '@langchain/classic/tools'
import { NodeFileStore } from '@langchain/classic/stores/file/node'
import { HumanMessage } from '@langchain/core/messages'
import { initChatModel, createAgent } from 'langchain'
import { tool } from '@langchain/core/tools'
import fs from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'

const createFileTools = async () => {
  const storePath = path.resolve('/Users/brolylee/2026web/ai-ts')
  const fileStore = new NodeFileStore(storePath)
  const readFileTool = new ReadFileTool({ store: fileStore })
  const writeFileTool = new WriteFileTool({ store: fileStore })
  return [readFileTool, writeFileTool]
}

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

const run = async () => {
  const model = await initChatModel('deepseek-v4-flash', {
    baseURL: 'https://api.deepseek.com/v1',
    apiKey: process.env.DEEPSEEK_API_KEY!,
    temperature: 0,
    modelProvider: 'deepseek',
    extraParams: { reasoning_content: true },
  })
  const tools = await createFileTools()

  const agent = createAgent({
    model,
    //   tools: [getWeatherTool],
    tools: [...tools, listDirectory] as any,
    systemPrompt:
      '你是本地文件管理助手，你可以读取和写入文件、列出目录下的文件。',
  })

  const stream = await agent.streamEvents(
    {
      messages: [
        // new HumanMessage('读取文件内容tools.ts'),
        new HumanMessage('列出当前目录下文件'),
      ],
    },
    { version: 'v3' },
  )

  console.log('===== 开始流式输出 =====\n')

  // 使用 stream.messages 遍历每一个完整的消息节点
  for await (const message of stream.messages) {
    // 1. 检查推理过程 (Reasoning)
    // 某些模型通过 message.output 的 contentBlocks 暴露推理
    const fullMessage = await message.output

    // 如果存在 reasoning 块，先输出推理
    if (fullMessage.contentBlocks) {
      for (const block of fullMessage.contentBlocks) {
        if (block.type === 'reasoning') {
          process.stdout.write(`\n[推理过程]: ${block.reasoning}\n`)
        }
      }
    }

    // 2. 输出最终回复文本
    process.stdout.write('\n[最终回复]: ')
    for await (const token of message.text) {
      process.stdout.write(token)
    }
  }

  console.log('\n\n✅ 流式输出结束')
}

run().catch(console.error)
