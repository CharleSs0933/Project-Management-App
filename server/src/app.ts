import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { errorHandler } from "./lib/errors";

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  if (process.env.NODE_ENV !== "test") app.use(morgan("common"));
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV === "test") {
    app.get("/__boom", () => {
      throw new Error("boom");
    });
  }

  app.use(errorHandler);
  return app;
}
