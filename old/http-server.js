import http from 'http';

let notes = [
    {id: 1, text: "im first"},
    {id: 2, text: "im second"},
    {id: 3, text: "im 3"},
    {id: 4, text: "im 4"},
    {id: 5, text: "im 5"},
];
let nextId = 6;

function sendJson (res, status, data) {
    res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'});
    res.end(JSON.stringify(data));
}ÎÏ

const server = http.createServer((req, res) => {
    const { method, url } = req;
    console.log(`${method} ${url}`);

    const segments = url.split('/').filter(Boolean);
    const isCollectionRoute = segments.length === 1 && segments[0] === 'notes';
    const isItemRoute = segments.length === 2 && segments[0] === 'notes';

    if(method === 'GET' && isCollectionRoute) {
        return sendJson(res, 200, notes);
    }

    if(method === 'GET' && isItemRoute) {
        const noteId = Number(segments[1]);

        if(!Number.isInteger(noteId) || noteId <= 0 ) {
            return sendJson(res, 400, {error: 'Incorrect note ID'})
        }

        const note = notes.find((item) => item.id === noteId);
        if (note === undefined) {
            return sendJson(res, 404, {error: 'Note with that ID does not exist'})
        }

        return sendJson(res, 200, note);
    }

    if(method === 'DELETE' && isItemRoute) {
        const noteId = Number(segments[1]);

        if(!Number.isInteger(noteId) || noteId <= 0 ) {
            return sendJson(res, 400, {error: 'Incorrect note ID'})
        }

        const note = notes.find((item) => item.id === noteId);
        if (note === undefined) {
            return sendJson(res, 404, {error: 'Note with that ID does not exist'})
        }

        notes = notes.filter((item) => item.id !== noteId);
        return sendJson(res, 200, note);
    }

    if(method === 'POST' && url === '/notes') {
        let body = '';

        req.on('data', (chunk) => {
            body += chunk;
        })

        req.on('end', () => {
            try {
                const parsed = JSON.parse(body);
                if (!parsed.text) {
                    return sendJson(res, 400, {error: "Field 'text' is required"})
                }
                const newNote = {
                    id: nextId,
                    text: parsed.text,
                }
                notes.push(newNote);
                console.log('Добавлено: ', newNote);
                nextId++;

                return sendJson(res, 201, newNote)
            } catch (err) {
                return sendJson(res, 400, {error: 'Invalid JSON'});
            }
        })
        return;
    }
    return sendJson(res, 404, {error: "Not Found"})
}
)

const PORT = 3000;
server.listen(PORT, () => console.log('Server is running on port: ' + PORT));