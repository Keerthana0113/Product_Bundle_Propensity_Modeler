import axios from "axios";
import { env } from "../config/env.js";

export const mlClient = axios.create({
  baseURL: `${env.mlServiceUrl}/api/ml-service`,
  timeout: 180000,
});
