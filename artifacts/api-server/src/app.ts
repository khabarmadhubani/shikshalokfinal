import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes";
import { logger } from "./lib/logger";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", router);

if (process.env.NODE_ENV === "production") {
  const publicDir = path.resolve(__dirname, "..", "public");

  const staticApps = [
    { prefix: "/admin", folder: "admin" },
    { prefix: "/educator-panel", folder: "educator-panel" },
    { prefix: "/website", folder: "website" },
    { prefix: "/mobile", folder: "mobile" },
  ];

  for (const { prefix, folder } of staticApps) {
    const appDir = path.join(publicDir, folder);
    app.use(prefix, express.static(appDir));
    app.get(`${prefix}/*splat`, (_req, res) => {
      res.sendFile(path.join(appDir, "index.html"));
    });
  }
}

app.get("/", (_req, res) => {
  res.redirect("/website/");
});

export default app;
