import { createAgent, tool, initChatModel } from 'langchain'
import * as z from 'zod'
import { HumanMessage } from '@langchain/core/messages'

const weatherHandler = (input: { location: string }): string => {
  const weatherInfo = { city: input.location, temp: '26℃', condition: 'Sunny' }
  return JSON.stringify(weatherInfo)
}

const getWeatherTool = tool(weatherHandler, {
  schema: z.object({ location: z.string() }),
  name: 'GetWeather',
  description: 'Get weather',
})

const run = async () => {
  const model = await initChatModel('deepseek-v4-flash', {
    baseURL: 'https://api.deepseek.com/v1',
    apiKey: process.env.DEEPSEEK_API_KEY!,
    temperature: 0,
    modelProvider: 'deepseek',
    extraParams: { reasoning_content: true },
  })

  const agent = createAgent({
    model,
    tools: [getWeatherTool],
    systemPrompt: 'You are a weather assistant. Use GetWeather tool.',
  })

  const stream = await agent.streamEvents(
    { messages: [new HumanMessage('北京天气如何?')] },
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
