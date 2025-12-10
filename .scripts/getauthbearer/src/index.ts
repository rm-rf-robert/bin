import axios, { AxiosError } from "axios";
import clipboard from "clipboardy";
import { program } from "commander";

// ============ Config ============

enum Env {
  Local = "local",
  Staging = "staging",
}

const BASE_URLS: Record<Env, string> = {
  [Env.Local]: "http://localhost:8082",
  [Env.Staging]: "https://core.staging.kira-learning.com",
};

const CREDENTIALS: Record<Env, { email: string; password: string }> = {
  [Env.Local]: { email: "teacher@example.com", password: "password" },
  [Env.Staging]: { email: "rcachor99@gmail.com", password: "Anything123!" },
};

const DEFAULT_ENV = Env.Local;

// ============ Types ============

interface LoginResponse {
  code: number;
  message: string;
  data: {
    token: string;
    refreshToken: string;
    currentRole: string;
    userId: string;
  };
}

// ============ Utils ============

const log = {
  success: (env: Env, email: string) => {
    console.log(`[${env}] user: ${email}`);
    console.log("copied to clipboard");
  },
  error: (env: Env, message: string) => {
    console.error(`[ERROR][${env}] Login failed: ${message}`);
  },
};

// ============ API ============

const login = async (env: Env, email: string, password: string): Promise<LoginResponse> => {
  const { data } = await axios.post<LoginResponse>(
    `${BASE_URLS[env]}/login/login`,
    { username: email, password }
  );
  return data;
};

// ============ Actions ============

const authenticate = async (env: Env, email?: string, password?: string) => {
  if (!Object.values(Env).includes(env)) {
    console.error(`Invalid env "${env}". Use: ${Object.values(Env).join(" | ")}`);
    process.exit(1);
  }

  const creds = CREDENTIALS[env];
  const finalEmail = email || creds.email;
  const finalPassword = password || creds.password;

  try {
    const result = await login(env, finalEmail, finalPassword);

    if (result.code === 200 && result.data) {
      console.log(`Bearer ${result.data.token}\n`);
      await clipboard.write(result.data.token);
      log.success(env, finalEmail);
    } else {
      log.error(env, result.message);
    }
  } catch (error) {
    const message = error instanceof AxiosError
      ? error.response?.data?.message || error.message
      : "Unknown error";
    log.error(env, message);
  }
};

// ============ CLI ============

program
  .name("auth")
  .description("Get bearer token for Kira Learning API")
  .argument("[env]", `environment: ${Object.values(Env).join(" | ")}`, DEFAULT_ENV)
  .argument("[email]", "user email (defaults per env)")
  .argument("[password]", "user password (defaults per env)")
  .action(authenticate);

program.parse();
