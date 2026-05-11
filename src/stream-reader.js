import {createClient} from "redis";
import {REDIS_URL} from "./config.js";

const redis = createClient({
    url: REDIS_URL
});
redis.on('error', (err) => console.error(err));
await redis.connect();

console.log('Listening for new stream events...!');

let lastId = "0";

while (true) {
    const response = await redis.xRead(
        [{key: 'notes:stream', id: lastId}],
        {BLOCK: 0, COUNT: 10}
    );

    if (!response) continue;

    for (const stream of response) {
        for (const msg of stream.messages) {
            const { type, id, note } = msg.message;
            if (type === 'created') {
                console.log(`[${msg.id}] 📝 Created note #${id}: ${note}`);
            } else if (type === 'deleted') {
                console.log(`[${msg.id}] 🗑️ Deleted note #${id}: ${note}`);
            }
            lastId = msg.id;
        }
    }
}