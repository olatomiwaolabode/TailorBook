import Fastify from "fastify";
const app = Fastify({ logger: true });
app.get("/health", async () => ({ status: "ok" }));
const port = Number(process.env.PORT ?? 4000);
try {
    await app.listen({ host: "0.0.0.0", port });
}
catch (error) {
    app.log.error(error);
    process.exitCode = 1;
}
