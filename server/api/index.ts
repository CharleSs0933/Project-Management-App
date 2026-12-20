// Điểm vào cho Vercel: mọi request được chuyển về đây (xem vercel.json), Express xử lý định tuyến.
// Biến môi trường do Vercel cấp, không cần dotenv.
import { createApp } from "../src/app";

export default createApp();
