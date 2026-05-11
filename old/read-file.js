import fs from 'fs/promises';

async function main() {
    const [fileName] = process.argv.slice(2);

    if (!fileName) {
        console.error('\nУкажите имя файла: node read-file.js <имя>')
        process.exit(1);
    }

    try {
        const data = await fs.readFile(fileName, 'utf-8');
        console.log(data);
    } catch (e) {
        console.error(`Ошибка при чтении файла: ${e.message}`);
        process.exit(1);
    }
}

main()