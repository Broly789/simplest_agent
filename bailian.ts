import { initChatModel } from 'langchain'


async function run () {
    const model = await initChatModel('qwen3.5-flash', {
        temperature: 0,
        modelProvider: 'openai',
        apiKey: process.env.DASHSCOPE_API_KEY,
        configuration: {
            baseURL: 'https://llm-db636ykwh1lys64a.cn-beijing.maas.aliyuncs.com/compatible-mode/v1',
        }
    })

    // const response = await model.invoke([
    //     { role: "user", content: "Hello, who are you?" },
    // ])
    // console.log(response.content)
        // 使用 stream() 代替 invoke()
    const stream = await model.stream([
        { role: "user", content: "Hello, who are you?" },
    ]);

    // 实时打印每个 chunk 的内容
    for await (const chunk of stream) {
        // chunk.content 通常包含生成的 token 片段
        process.stdout.write(chunk.content as string);
    }
}
run()