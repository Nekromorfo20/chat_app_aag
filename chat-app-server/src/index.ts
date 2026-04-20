import { createServer } from './server';

const server = createServer();

console.log(`Aplicacion ejecutandose en http://localhost:${server.port}`);
