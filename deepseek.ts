import { initChatModel } from 'langchain'
import * as z from 'zod'
import { tool } from '@langchain/core/tools'
import { BaseMessage, ToolMessage, HumanMessage } from "@langchain/core/messages";

/** 解析内容转纯文本 */
function parseContentToString(content: string | Array<{ type: string; text?: string }>): string {
  if (typeof content === 'string') return content;
  let fullText = '';
  content.forEach(item => {
    if (item.type === 'text' && item.text) fullText += item.text;
  });
  return fullText;
}

// 工具逻辑抽离，规避func类型报错
const weatherHandler = (input: { location: string }): string => {
  const weatherInfo = {
    city: input.location,
    今日温度: "26℃ ~ 34℃",
    天气状况: "多云转晴",
    风向风力: "东风2级",
    空气湿度: "45%"
  };
  return JSON.stringify(weatherInfo);
};

const getWeatherTool = tool(weatherHandler, {
  schema: z.object({
    location: z.string().describe("The city and state, e.g. San Francisco, CA"),
  }),
  name: "GetWeather",
  description: "Get the current weather in a given location",
})

async function run() {
    const model = await initChatModel('deepseek-v4-flash', {
        baseURL: 'https://api.deepseek.com/v1',
        apiKey: process.env.DEEPSEEK_API_KEY,
        temperature: 0,
        modelProvider: 'deepseek',
        extraParams: { reasoning_content: false } // 开启思考链返回
    })

    const modelWithTools = model.bindTools([getWeatherTool]);

    let messages: BaseMessage[] = [new HumanMessage("今天北京天气如何?")];

    // 1. 一次性拿到完整AI回复（最简单无分片类型坑）
    const aiResponse = await modelWithTools.invoke(messages);

    // 打印AI思考过程（invoke会把完整推理内容存在additional_kwargs里）
    console.log("===== 思考过程 =====\n");
    const think = aiResponse.additional_kwargs?.reasoning_content;
    if (typeof think === "string") console.log(think);
    console.log("\n");

    // 修复flatMap报错：空文本替换为空数组
    if (aiResponse.content === "") aiResponse.content = [];
    messages.push(aiResponse);

    if (aiResponse.tool_calls && aiResponse.tool_calls.length > 0) {
        const toolCall = aiResponse.tool_calls[0];
        if (!toolCall || !toolCall.id || !toolCall.args) return;

        console.log("===== 触发工具调用 =====");
        console.log(JSON.stringify(aiResponse.tool_calls, null, 2));

        const args = toolCall.args as { location: string };
        const toolResult = weatherHandler(args);

        messages.push(new ToolMessage({
            tool_call_id: toolCall.id!,
            content: toolResult
        }));

        // 最终回答保留流式逐字输出
        console.log("\n===== 工具执行完毕，生成最终天气回复 =====\n");
        const finalStream = await model.stream(messages);
        for await (const chunk of finalStream) {
            const text = parseContentToString(chunk.content);
            process.stdout.write(text);
        }
    }

    console.log("\n\n✅ 流式输出结束");
}

run().catch(console.error);