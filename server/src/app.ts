import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { errorHandler } from "./lib/errors";
import { requireAuth } from "./middleware/auth";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import projectRoutes from "./routes/projectRoutes";
import ticketRoutes from "./routes/ticketRoutes";
import epicRoutes from "./routes/epicRoutes";
import backlogRoutes from "./routes/backlogRoutes";
import sprintRoutes from "./routes/sprintRoutes";
import meRoutes from "./routes/meRoutes";
import commentRoutes from "./routes/commentRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import wbsRoutes from "./routes/wbsRoutes";
import attachmentRoutes from "./routes/attachmentRoutes";

export function createApp(): express.Express {
  const app = express();
  app.use(helmet());
  if (process.env.NODE_ENV !== "test") app.use(morgan("common"));
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/auth", authRoutes);

  if (process.env.NODE_ENV === "test") {
    app.get("/__boom", () => {
      throw new Error("boom");
    });
  }

  // Mọi route bên dưới yêu cầu đăng nhập.
  app.use(requireAuth);
  app.use("/users", userRoutes);
  app.use("/project", projectRoutes);
  app.use("/tickets", ticketRoutes);
  app.use("/epics", epicRoutes);
  app.use("/backlog", backlogRoutes);
  app.use("/sprints", sprintRoutes);
  app.use("/me", meRoutes);
  app.use("/comments", commentRoutes);
  app.use("/notifications", notificationRoutes);
  app.use("/wbs", wbsRoutes);
  app.use("/attachments", attachmentRoutes);

  app.use(errorHandler);
  return app;
}
