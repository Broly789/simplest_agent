import { ChatDeepSeek } from '@langchain/deepseek';
import { z } from 'zod';

const llmForToolCalling = new ChatDeepSeek({
  model: "deepseek-chat",
  temperature: 0,
  // other params...
});

const GetWeather = {
  name: "GetWeather",
  description: "Get the current weather in a given location",
  schema: z.object({
    location: z.string().describe("The city and state, e.g. San Francisco, CA")
  }),
}

const GetPopulation = {
  name: "GetPopulation",
  description: "Get the current population in a given location",
  schema: z.object({
    location: z.string().describe("The city and state, e.g. San Francisco, CA")
  }),
}
const input = `Translate "I love CHINA" into Chinese.`;

const llmWithTools = llmForToolCalling.bindTools([GetWeather, GetPopulation]);
const aiMsg = await llmWithTools.invoke(
  input
);
console.log(aiMsg.content);