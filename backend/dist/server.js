"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fastify_1 = __importDefault(require("fastify"));
const app = (0, fastify_1.default)({ logger: true });
app.get("/health", async () => ({ status: "ok" }));
const port = Number(process.env.PORT ?? 4000);
try {
    await app.listen({ host: "0.0.0.0", port });
}
catch (error) {
    app.log.error(error);
    process.exitCode = 1;
}
