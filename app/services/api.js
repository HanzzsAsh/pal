// app/services/api.js
import axios from "axios";

const api = axios.create({
  baseURL: "https://api.projectpal.online", // ✅ Backend domain
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
