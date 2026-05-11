import {createClient} from "redis";

const subscriber = createClient({
    url: "redis://localhost:6379"
});
subscriber.on("error", (err) => console.error("Subscriber error:", err));

await subscriber.connect();
console.log("Subscriber connected!");

await subscriber.subscribe("notes:events", (message, channel) => {
    console.log(`[${channel}] ${message}`);
})

console.log("Listening for messages on notes:events");