import fs from 'fs';

fs.readFile('app.js', 'utf-8', (err, data) => {
    if (err) {
        console.error('Ошибка', err);
        return;
    }
    console.log('Содержимое: ', data);
});

console.log('Я выведусь раньше!')