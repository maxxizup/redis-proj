import express from 'express';

const app = express();
const PORT = 3000;

app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
})
app.use(express.json());

let notes = [
    {id: 1, text: "im first"},
    {id: 2, text: "im second"},
    {id: 3, text: "im 3"},
    {id: 4, text: "im 4"},
    {id: 5, text: "im 5"},
];
let nextId = 6;

app.get('/notes', (req, res) => {
    return res.json(notes);
})

app.get('/notes/:id', (req, res) => {
    const noteId = Number(req.params.id);
    if(!Number.isInteger(noteId)) {
        return res.status(400).json({msg: "Invalid note ID"});
    }
    const necessaryNote = notes.find(note => note.id === noteId);
    if(necessaryNote !== undefined) {
        return res.json(necessaryNote);
    }
    return res.status(404).json({msg: "No such note"});
})

app.post('/notes', (req, res) => {
    const noteBody = req.body;
    if(!noteBody.text) {
        return res.status(400).json({msg: "Incorrect note Body. Field 'text' is required"});
    }
    const newNote = {
        id: nextId++,
        text: noteBody.text,
    }
    notes.push(newNote);
    return res.json(newNote);
})

app.delete('/notes/:id', (req, res) => {
    const noteId = Number(req.params.id);
    if(!Number.isInteger(noteId)) {
        return res.status(400).json({msg: "Invalid note ID"});
    }
    const necessaryNote = notes.find(note => note.id === noteId);
    if(necessaryNote !== undefined) {
        notes = notes.filter(note => note.id !== noteId);
        return res.json(necessaryNote);
    }
    return res.status(404).json({msg: "No such note"});
})

app.listen(PORT, () => {
    console.log('Server started on http://localhost:' + PORT);
})