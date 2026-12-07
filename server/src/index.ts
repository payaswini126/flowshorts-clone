import app from './app.js';

const port = Number(process.env.PORT ?? 4317);
app.listen(port, () => console.log(`LoopShorts API on http://localhost:${port}`));
