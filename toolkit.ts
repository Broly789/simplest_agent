import { HumanMessage } from '@langchain/core/messages'
import { initChatModel, createAgent } from 'langchain'
import { createFileTools } from './tools'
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
    tools: tools,
    systemPrompt:
      '你是本地文件管理助手，你可以读取和写入文件、列出目录下的文件。',
  })

  const stream = await agent.streamEvents(
    {
      messages: [
        // new HumanMessage('读取文件内容tools.ts'),
        // new HumanMessage('列出当前目录下文件（使用ls -a命令，包含隐藏文件）。'),
        new HumanMessage('创建a.js 内容 console.log(123)。'),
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
