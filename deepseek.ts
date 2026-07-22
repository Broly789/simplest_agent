import { initChatModel } from 'langchain'


async function run () {
    const model = await initChatModel('deepseek-v4-flash', {
        baseURL: 'https://api.deepseek.com/v1',
        apiKey: process.env.DEEPSEEK_API_KEY,
        temperature: 0,
        modelProvider: 'deepseek'
    })

    // const response = await model.invoke([
    //     { role: "user", content: "Hello, who are you?" },
    // ])
    // console.log(response.content)
        const stream = await model.stream([
        { role: "user", content: "简单介绍下周杰伦?" },
    ]);

    let thinking = true
    // 实时打印每个 chunk 的内容
    for await (const chunk of stream) {
        // chunk.content 通常包含生成的 token 片段
        if (thinking) { // 思考模式
            if (chunk.additional_kwargs.reasoning_content) {
                process.stdout.write(chunk.additional_kwargs.reasoning_content as string);
            } else {
                thinking = false
            }
            return
        }
        process.stdout.write(chunk.content as string);
    }
}
run()