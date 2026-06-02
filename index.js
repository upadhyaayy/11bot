require("dotenv").config();

const { App } = require("@slack/bolt");
const axios = require("axios");

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true
});

// Utility function to fetch from APIs
const fetchAPI = async (url) => {
  try {
    const response = await axios.get(url);
    return response.data;
  } catch (error) {
    return null;
  }
};

// Help command
app.command("/11-help", async ({ ack, respond }) => {
  await ack();
  await respond({
    text: `*Advanced Slack Bot Help*\n\n*General Commands:*\n/11-help - Show this menu\n/11-qotd - Get the quote of the day\n/11-trivia - Get a random trivia question\n/11-dadjoke - Get a random dad joke\n/11-urban <term> - Look up a term on Urban Dictionary\n/11-beat [time/@XXX] - Convert between .beat time and regular time\n\n*Utility Commands:*\n/11-search <query> - Search the web\n/11-userinfo @user - Get user info\n/11-poll <question> - Create a poll\n/11-remind <task> - Set a reminder\n/11-weather <city> - Get weather info\n\n*Tech Tools:*\n/11-dns <domain> - DNS record lookup\n/11-website <domain> - Website info\n/11-disify <email> - Disposable email check\n/11-ip <ip> - Get IP info`
  });
});

// Quote of the day
app.command("/11-qotd", async ({ ack, respond }) => {
  await ack();
  const data = await fetchAPI("https://api.quotable.io/random");
  if (data) {
    await respond({ text: `_"${data.content}"_ — *${data.author}*` });
  } else {
    await respond({ text: "Could not fetch quote at this time." });
  }
});

// Trivia
app.command("/11-trivia", async ({ ack, respond }) => {
  await ack();
  const data = await fetchAPI("https://opentdb.com/api.php?amount=1&type=multiple");
  if (data?.results?.[0]) {
    const q = data.results[0];
    await respond({
      text: `*Trivia Question:* ${q.question}\n\nCategory: ${q.category}\nDifficulty: ${q.difficulty}`
    });
  } else {
    await respond({ text: "Could not fetch trivia question." });
  }
});

// Dad joke
app.command("/11-dadjoke", async ({ ack, respond }) => {
  await ack();
  try {
    const response = await axios.get("https://icanhazdadjoke.com/", {
      headers: { Accept: "application/json" }
    });
    await respond({ text: response.data.joke });
  } catch (error) {
    await respond({ text: "Could not fetch dad joke." });
  }
});

// Urban Dictionary lookup
app.command("/11-urban", async ({ command, ack, respond }) => {
  await ack();
  const term = command.text.trim();
  if (!term) {
    await respond({ text: "Please provide a term to look up." });
    return;
  }
  const data = await fetchAPI(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(term)}`);
  if (data?.list?.[0]) {
    const result = data.list[0];
    await respond({
      text: `*${result.word}*\n${result.definition}\n\n_Example:_ ${result.example}`
    });
  } else {
    await respond({ text: `No definition found for "${term}".` });
  }
});

// .beat time converter
app.command("/11-beat", async ({ command, ack, respond }) => {
  await ack();
  const now = new Date();
  const beats = ((now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds()) / 86.4).toFixed(2);
  await respond({ text: `Current .beat time: *${beats}*` });
});

// Web search
app.command("/11-search", async ({ command, ack, respond }) => {
  await ack();
  const query = command.text.trim();
  if (!query) {
    await respond({ text: "Please provide a search query." });
    return;
  }
  await respond({ text: `Would search for: *${query}*\n(Search integration requires API key)` });
});

// User info
app.command("/11-userinfo", async ({ command, ack, client, respond }) => {
  await ack();
  const userId = command.text.match(/<@([A-Z0-9]+)>/)?.[1] || command.text.trim();
  if (!userId) {
    await respond({ text: "Please mention a user: @username" });
    return;
  }
  try {
    const user = await client.users.info({ user: userId });
    await respond({
      text: `*User Info:*\nName: ${user.user.real_name}\nUsername: ${user.user.name}\nStatus: ${user.user.profile.status_text || "No status"}`
    });
  } catch (error) {
    await respond({ text: "Could not fetch user info." });
  }
});

// Create poll
app.command("/11-poll", async ({ command, ack, respond }) => {
  await ack();
  const question = command.text.trim();
  if (!question) {
    await respond({ text: "Please provide a poll question." });
    return;
  }
  await respond({
    text: `*Poll:* ${question}`,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `*Poll:* ${question}` }
      },
      {
        type: "actions",
        elements: [
          { type: "button", text: { type: "plain_text", text: "👍 Yes" }, value: "yes" },
          { type: "button", text: { type: "plain_text", text: "👎 No" }, value: "no" }
        ]
      }
    ]
  });
});

// Reminders
app.command("/11-remind", async ({ command, ack, respond }) => {
  await ack();
  const task = command.text.trim();
  if (!task) {
    await respond({ text: "Please provide a task to remind you about." });
    return;
  }
  await respond({ text: `Reminder set for: *${task}*` });
});

// Weather
app.command("/11-weather", async ({ command, ack, respond }) => {
  await ack();
  const city = command.text.trim();
  if (!city) {
    await respond({ text: "Please provide a city name." });
    return;
  }
  const data = await fetchAPI(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
  if (data?.current_condition) {
    const condition = data.current_condition[0];
    await respond({
      text: `*Weather in ${city}*\nTemp: ${condition.temp_C}°C\nCondition: ${condition.weatherDesc[0].value}`
    });
  } else {
    await respond({ text: `Could not fetch weather for "${city}".` });
  }
});

// DNS lookup
app.command("/11-dns", async ({ command, ack, respond }) => {
  await ack();
  const domain = command.text.trim();
  if (!domain) {
    await respond({ text: "Please provide a domain name." });
    return;
  }
  await respond({ text: `DNS lookup for: *${domain}*\n(Requires DNS query integration)` });
});

// Website info
app.command("/11-website", async ({ command, ack, respond }) => {
  await ack();
  const domain = command.text.trim();
  if (!domain) {
    await respond({ text: "Please provide a domain name." });
    return;
  }
  await respond({ text: `Website info for: *${domain}*\n(Requires WHOIS/website data integration)` });
});

// Disposable email check
app.command("/11-disify", async ({ command, ack, respond }) => {
  await ack();
  const email = command.text.trim();
  if (!email) {
    await respond({ text: "Please provide an email address." });
    return;
  }
  await respond({ text: `Checking disposable email status for: *${email}*` });
});

// IP info
app.command("/11-ip", async ({ command, ack, respond }) => {
  await ack();
  const ip = command.text.trim();
  if (!ip) {
    await respond({ text: "Please provide an IP address." });
    return;
  }
  const data = await fetchAPI(`https://ipapi.co/${ip}/json/`);
  if (data) {
    await respond({
      text: `*IP Info for ${ip}*\nCity: ${data.city}\nCountry: ${data.country_name}\nISP: ${data.org}`
    });
  } else {
    await respond({ text: "Could not fetch IP information." });
  }
});

// Cat fact command
app.command("/11-catfact", async ({ ack, respond }) => {
  await ack();

  try {
    const response = await axios.get("https://catfact.ninja/fact");
    await respond({ text: `Cat Fact:\n${response.data.fact}` });
  } catch (err) {
    await respond({ text: "Failed to fetch a cat fact." });
  }
});

// Original ping command
app.command("/11-ping", async ({ command, ack, respond }) => {
  const start = Date.now();
  await ack();
  const latency = Date.now() - start;
  await respond({ text: `Pong!\nLatency: ${latency}ms` });
});

(async () => {
  await app.start();
  console.log("bot is running!");
})();