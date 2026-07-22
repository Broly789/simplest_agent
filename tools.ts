import { initChatModel } from "langchain/chat_models/universal";
import { z } from "zod/v3";
import { tool } from "@langchain/core/tools";

const getWeatherTool = tool(
  (input) => {
    // Do something with the input
    return JSON.stringify(input);
  },
  {
    schema: z
      .object({
        location: z
          .string()
          .describe("The city and state, e.g. San Francisco, CA"),
      })
      .describe("Get the current weather in a given location"),
    name: "GetWeather",
    description: "Get the current weather in a given location",
  }
);

const getPopulationTool = tool(
  (input) => {
    // Do something with the input
    return JSON.stringify(input);
  },
  {
    schema: z
      .object({
        location: z
          .string()
          .describe("The city and state, e.g. San Francisco, CA"),
      })
      .describe("Get the current population in a given location"),
    name: "GetPopulation",
    description: "Get the current population in a given location",
  }
);

const configurableModel = await initChatModel("gpt-4", {
  configurableFields: ["model", "modelProvider", "apiKey"],
  temperature: 0,
});

const configurableModelWithTools = configurableModel.bindTools([
  getWeatherTool,
  getPopulationTool,
]);

const configurableToolResult = await configurableModelWithTools.invoke(
  "Which city is hotter today and which is bigger: LA or NY?",
  {
    configurable: {
      apiKey: process.env.OPENAI_API_KEY,
    },
  }
);

const configurableToolResult2 = await configurableModelWithTools.invoke(
  "Which city is hotter today and which is bigger: LA or NY?",
  {
    configurable: {
      model: "claude-sonnet-4-5-20250929",
      apiKey: process.env.ANTHROPIC_API_KEY,
    },
  }
);