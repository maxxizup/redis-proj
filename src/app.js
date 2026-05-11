import {createClient} from "redis";
import express from "express";
import {PORT, REDIS_URL, CACHE_TTL_ITEM, CACHE_TTL_LIST} from "./config.js";

const app = express();

let redisConnected = false;

// --- REDIS CLIENT ---
const redis = createClient({
    url: REDIS_URL,
    socket: {
        reconnectStrategy: (attempts) => Math.min(attempts * 200, 5000),
    }
});
redis.on('error', (err) => {
    if (redisConnected) {
        console.error('Redis disconnected:', err.message);
        redisConnected = false;
    }
});
redis.on('ready', () => {
    console.log('Connected to Redis!');
    redisConnected = true;
});
redis.on('end', () => {
    redisConnected = false;
});
redis.connect();

// --- MIDDLEWARE ---
app.use((req, res, next) => {
    const { method, url } = req;
    console.log(`${method} ${url}`);
    next();
});
app.use(express.json());

// --- In-memory DB ---
let notes = [
    {id: 1, text: "Сделать уроки"},
    {id: 2, text: "Погулять с собакой"},
    {id: 3, text: "Решить вопрос с недвижимостью"},
    {id: 4, text: "Позвонить маме"},
    {id: 5, text: "Купить хлеб"},
]
let nextId = 6;

const slowDbDelay = (ms = 1000) => new Promise(resolve => setTimeout(resolve, ms));
const safeGet = async (key) => {
    if (!redisConnected) return null;
    try {
        return await redis.get(key);
    } catch (e) {
        console.error("Redis error:", e.message);
        return null;
    }
};
const safeSet = async (key, value, ttl) => {
    if (!redisConnected) return null;
    try {
        return await redis.set(key, JSON.stringify(value), {EX: ttl});
    } catch (e) {
        console.error("Redis error:", e.message);
    }
};
const safeDel = async (key) => {
    if (!redisConnected) return null;
    try {
        return await redis.del(key);
    } catch (e) {
        console.error("Redis error:", e.message);
    }
};
const safePublish = async (key, value) => {
    if (!redisConnected) return null;
    try {
        await redis.publish(key, JSON.stringify(value))
    } catch (e) {
        console.error("Redis error:", e.message);
    }
};
const safeXAdd = async (key, fields) => {
    if (!redisConnected) return null;
    try {
        await redis.xAdd(key, "*", fields);
    } catch (e) {
        console.error("Redis error:", e.message);
    }
};

// --- ROUTES ---
app.get('/notes', async (req, res) => {
    const cacheKey = 'notes:all';

    const cached = await safeGet(cacheKey);
    if (cached) {
        console.log('CACHE HIT:', cacheKey);
        return res.json(JSON.parse(cached));
    }

    console.log('CACHE MISS:', cacheKey);
    await slowDbDelay();
    const data = notes;
    await safeSet(cacheKey, data, CACHE_TTL_LIST);

    return res.json(data);
});

app.get('/notes/:id', async (req, res) => {
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId)) {
        return res.status(400).json({msg: "Bad request. Invalid note ID!"})
    }

    const cacheKey = `notes:${noteId}`;
    const cached = await safeGet(cacheKey);
    if (cached) {
        console.log('CACHE HIT:', cacheKey);
        return res.json(JSON.parse(cached));
    }

    console.log('CACHE MISS:', cacheKey);
    await slowDbDelay();
    const note = notes.find(n => n.id === noteId);
    if (!note) {
        return res.status(404).json({msg: "Note with that ID does not exist!"})
    }

    await safeSet(cacheKey, note, CACHE_TTL_ITEM);
    return res.json(note);
});

app.post('/notes', async (req, res) => {
    const { text } = req.body ?? {};
    if (!text) {
        return res.status(400).json({msg: "Bad request. Field 'text' is required!"});
    }

    const newNote = {
        id: nextId++,
        text,
    }
    notes.push(newNote);

    await safeDel('notes:all');
    console.log("CACHE INVALIDATED: notes:all");

    await safePublish('notes:events', {type: "created", id: newNote.id, note: newNote.text});
    await safeXAdd('notes:stream', {type: "created", id: String(newNote.id), note: newNote.text});

    return res.json(newNote);
});

app.delete('/notes/:id', async (req, res) => {
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId)) {
        return res.status(400).json({msg: "Bad request. Invalid note ID!"});
    }

    const note = notes.find(n => n.id === noteId);
    if (!note) {
        return res.status(404).json({msg: "Note with that ID does not exist!"});
    }

    notes = notes.filter(n => n.id !== noteId);

    await safeDel('notes:all');
    await safeDel(`notes:${noteId}`);
    console.log("CACHE INVALIDATED:", "notes:all", `notes:${noteId}`);

    await safePublish('notes:events', {type: "deleted", id: note.id, note: note.text});
    await safeXAdd('notes:stream', {type: "deleted", id: String(note.id), note: note.text});

    return res.json(note);
});

app.listen(PORT, () => {
    console.log(`Server started on http://localhost:${PORT}`);
});