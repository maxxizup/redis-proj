import {createClient} from "redis";

const publisher = createClient({
    url: "redis://localhost:6379"
});
publisher.on("error", (err) => console.error("Publisher error:", err));

await publisher.connect();
console.log('Publisher connected');

const messages = [
    { type: 'created', noteId: 1, text: 'Первая заметка' },
    { type: 'updated', noteId: 1, text: 'Изменили первую' },
    { type: 'deleted', noteId: 1 },
];

for (const msg of messages) {
    const payload = JSON.stringify(msg);
    const subscribersCount = await publisher.publish("notes:events", payload);
    console.log(`Published: ${payload} (received by ${subscribersCount} subscribers)`);
    await new Promise((r) => setTimeout(r, 1000));
}

await publisher.quit();