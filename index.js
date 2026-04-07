const fs = require("fs");
const path = require("path");
const { login } = require("./connect/module/index");
const logger = require("./utils/logger");

// Suppress verbose fca logs and format important ones
const originalLog = console.log;
let accountName = "";
console.log = (...args) => {
    const message = args.join(" ");
   
    if (message.includes("[LOG]")) {
        if (message.includes("Successfully connected")) {
            logger.connected();
        } else if (message.includes("Hello,")) {
            const match = message.match(/Hello, (.+) \((\d+)\)/);
            if (match) {
                accountName = match[1];
                logger.verified(accountName);
                logger.ready();
            }
        }
        return;
    }
    originalLog(...args);
};

// Load config
let config;
try {
    config = JSON.parse(fs.readFileSync("config.json", "utf8"));
} catch (err) {
    console.error("✗ config.json is missing or malformed.", err);
    process.exit(1);
}

let credentials;
try {
    credentials = { appState: JSON.parse(fs.readFileSync("appstate.json", "utf8")) };
} catch (err) {
    console.error("✗ appstate.json is missing or malformed.", err);
    process.exit(1);
}

login(credentials, {
    online: true,
    updatePresence: true,
    selfListen: false,
    randomUserAgent: false
}, async (err, api) => {
    if (err) return console.error("LOGIN ERROR:", err);

    const botID = api.getCurrentUserID();
    config.BOT_ID = botID;

    // Refresh and save appstate
    try {
        const currentAppState = api.getAppState();
        if (currentAppState) {
            fs.writeFileSync("appstate.json", JSON.stringify(currentAppState, null, 2));
        }
    } catch (err) {
        console.log("[*] AppState refresh attempted");
    }

    // Auto-fetch name if not provided
    if (!config.NAME || config.NAME === "") {
        try {
            const userInfo = await new Promise((resolve, reject) => {
                api.getUserInfo(botID, (err, info) => {
                    if (err) reject(err);
                    else resolve(info[botID]);
                });
            });
            config.NAME = userInfo.name;
            fs.writeFileSync("config.json", JSON.stringify(config, null, 2));
        } catch (err) {
            config.NAME = "Bot";
        }
    }

    fs.writeFileSync("config.json", JSON.stringify(config, null, 2));
    
    // Display startup info with staggered timing
    logger.startup(config.NAME, botID);

    const commandsDir = path.join(__dirname, "modules", "commands");
    const commands = new Map();

    if (!fs.existsSync(commandsDir)) fs.mkdirSync(commandsDir, { recursive: true });

    const commandList = [];
    for (const file of fs.readdirSync(commandsDir).filter(f => f.endsWith(".js"))) {
        const command = require(path.join(commandsDir, file));
        if (command.name && typeof command.execute === "function") {
            commands.set(command.name, command);
            const prefixType = command.usePrefix !== false ? "prefixed" : "non-prefixed";
            commandList.push({ name: command.name, type: prefixType });
        }
    }

    // Display commands with staggered timing
    let delay = 100;
    commandList.forEach((cmd, index) => {
        setTimeout(() => {
            logger.item(cmd.name, cmd.type);
            if (index === commandList.length - 1) {
                setTimeout(() => logger.commandsLoaded(commands.size), 100);
            }
        }, delay + (index * 80));
    });

    api.listenMqtt(async (err, event) => {
        if (err || !event.body || event.type !== "message") return;

        const prefix = config.PREFIX;
        const usesPrefixFormat = event.body.startsWith(prefix);
        
        if (!usesPrefixFormat) return;

        const args = event.body.slice(prefix.length).trim().split(/ +/);
        const commandName = args.shift().toLowerCase();

        const command = commands.get(commandName);
        if (!command) return;

        // Check if command requires prefix
        if (command.usePrefix !== false && !usesPrefixFormat) {
            return;
        }

        try {
            await command.execute({ api, event, args });
        } catch (error) {
            console.error(`Error executing ${commandName}:`, error);
            api.sendMessageMqtt("❌ An error occurred while executing the command.", event.threadID, event.messageID);
        }
    });
});