import dotenv from "dotenv";
dotenv.config();
import { createApp } from "./app";

const port = Number(process.env.PORT) || 8000;
createApp().listen(port, "0.0.0.0", () => {
  console.log(`Server running on port ${port}`);
});
