import {createClient} from "redis";
import {REDIS_URL} from "./config.js";

const subscriber = createClient({
    url: REDIS_URL
})
subscriber.on("error", (err) => console.error("Err in notification service", err.message));

await subscriber.connect();
console.log("Subscriber connected");

await subscriber.subscribe("notes:events", (message, channel) => {
    const msg = JSON.parse(message)
    if (msg.type === "created") {
        return console.log(`[${channel}] 📝 Note #${msg.id} created: ${msg.note}`);
    } else if (msg.type === "deleted") {
        return console.log(`[${channel}] 🗑️  Note #${msg.id} deleted: ${msg.note}`);
    }
})

console.log("Listening for messages on notes:events");